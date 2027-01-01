#!/usr/bin/env python3
"""Assinatura do app do iPhone no Mac da nuvem do GitHub, sem Xcode aberto e sem Mac do Diego.

Usa a chave da App Store Connect (segredos ASC_*) para:
  preparar  -> garante o App ID do widget, cria um certificado de distribuição temporário
               (a chave privada nasce aqui e morre com a máquina), cria os perfis da App Store
               para o app e o widget, instala tudo e escreve os nomes em $GITHUB_ENV.
  limpar    -> revoga o certificado temporário e apaga os perfis criados (roda sempre no fim).
Revogar o certificado de distribuição não afeta builds já enviados ao TestFlight ou à loja.
"""
import base64, json, os, subprocess, sys, time, pathlib
import jwt, requests

API = 'https://api.appstoreconnect.apple.com/v1'
APP = 'br.com.mesadecambio.spot'
WIDGET = 'br.com.mesadecambio.spot.widget'
AVISO = 'br.com.mesadecambio.spot.aviso'  # extensão que escreve o nome no alerta de preço (31/12)
RELOGIO = 'br.com.mesadecambio.spot.watchkitapp'
RELOGIO_WIDGET = 'br.com.mesadecambio.spot.watchkitapp.widget'
ESTADO = pathlib.Path(os.environ.get('RUNNER_TEMP', '/tmp')) / 'assinatura.json'
KEYCHAIN = str(pathlib.Path(os.environ.get('RUNNER_TEMP', '/tmp')) / 'spot.keychain-db')
SENHA_KC = 'spot-ci'


def token():
    kid = os.environ['ASC_KEY_ID'].strip()
    iss = os.environ['ASC_ISSUER_ID'].strip()
    chave = pathlib.Path(os.path.expanduser(f'~/.appstoreconnect/private_keys/AuthKey_{kid}.p8')).read_text()
    agora = int(time.time())
    return jwt.encode({'iss': iss, 'iat': agora, 'exp': agora + 900, 'aud': 'appstoreconnect-v1'},
                      chave, algorithm='ES256', headers={'kid': kid, 'typ': 'JWT'})


def api(metodo, caminho, corpo=None, ok=(200, 201, 204)):
    r = requests.request(metodo, API + caminho, json=corpo, timeout=60,
                         headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json'})
    if r.status_code not in ok:
        print(f'{metodo} {caminho} -> {r.status_code}: {r.text[:800]}')
        sys.exit(1)
    return r.json() if r.content else {}


def bundle_id(ident, nome):
    for d in api('GET', f'/bundleIds?filter[identifier]={ident}&limit=50')['data']:
        if d['attributes']['identifier'] == ident:
            return d['id']
    print('Registrando App ID', ident)
    return api('POST', '/bundleIds', {'data': {'type': 'bundleIds', 'attributes':
               {'identifier': ident, 'name': nome, 'platform': 'IOS'}}})['data']['id']


def garantir_push(bid):
    caps = api('GET', f'/bundleIds/{bid}/bundleIdCapabilities')['data']
    if not any(c['attributes']['capabilityType'] == 'PUSH_NOTIFICATIONS' for c in caps):
        print('Ligando Push Notifications no App ID')
        api('POST', '/bundleIdCapabilities', {'data': {'type': 'bundleIdCapabilities',
            'attributes': {'capabilityType': 'PUSH_NOTIFICATIONS'},
            'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': bid}}}}})


def sh(*a):
    subprocess.run(a, check=True)


def preparar():
    app_id = bundle_id(APP, 'Spot')
    garantir_push(app_id)
    widget_id = bundle_id(WIDGET, 'Spot Widget')
    aviso_id = bundle_id(AVISO, 'Spot Aviso')
    relogio_id = bundle_id(RELOGIO, 'Spot Apple Watch')
    relogio_widget_id = bundle_id(RELOGIO_WIDGET, 'Spot Apple Watch Mostrador')

    tmp = pathlib.Path(os.environ.get('RUNNER_TEMP', '/tmp'))
    chave, csr = tmp / 'dist.key', tmp / 'dist.csr'
    sh('openssl', 'req', '-new', '-newkey', 'rsa:2048', '-nodes', '-keyout', str(chave),
       '-out', str(csr), '-subj', '/CN=Spot CI/O=Spot/C=BR')
    csr_txt = csr.read_text()
    cert = api('POST', '/certificates', {'data': {'type': 'certificates', 'attributes':
               {'certificateType': 'DISTRIBUTION', 'csrContent': csr_txt}}})['data']
    estado = {'cert': cert['id'], 'perfis': []}
    ESTADO.write_text(json.dumps(estado))
    der = tmp / 'dist.cer'
    der.write_bytes(base64.b64decode(cert['attributes']['certificateContent']))

    # Chaveiro próprio com a chave e o certificado
    wwdr = tmp / 'wwdr.cer'
    wwdr.write_bytes(requests.get('https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer', timeout=60).content)
    sh('security', 'create-keychain', '-p', SENHA_KC, KEYCHAIN)
    sh('security', 'set-keychain-settings', '-lut', '21600', KEYCHAIN)
    sh('security', 'unlock-keychain', '-p', SENHA_KC, KEYCHAIN)
    sh('security', 'import', str(chave), '-k', KEYCHAIN, '-T', '/usr/bin/codesign', '-T', '/usr/bin/security')
    sh('security', 'import', str(der), '-k', KEYCHAIN, '-T', '/usr/bin/codesign')
    subprocess.run(['security', 'import', str(wwdr), '-k', KEYCHAIN])
    sh('security', 'set-key-partition-list', '-S', 'apple-tool:,apple:,codesign:', '-s', '-k', SENHA_KC, KEYCHAIN)
    lista = subprocess.run(['security', 'list-keychains', '-d', 'user'], capture_output=True, text=True).stdout.split()
    sh('security', 'list-keychains', '-d', 'user', '-s', KEYCHAIN, *[x.strip('"') for x in lista])
    subprocess.run(['security', 'find-identity', '-v', '-p', 'codesigning', KEYCHAIN])
    chave.unlink()

    nomes = {}
    pastas = [pathlib.Path('~/Library/MobileDevice/Provisioning Profiles').expanduser(),
              pathlib.Path('~/Library/Developer/Xcode/UserData/Provisioning Profiles').expanduser()]
    for p in pastas:
        p.mkdir(parents=True, exist_ok=True)
    for ident, bid in ((APP, app_id), (WIDGET, widget_id), (AVISO, aviso_id), (RELOGIO, relogio_id), (RELOGIO_WIDGET, relogio_widget_id)):
        nome = f'Spot CI {ident[len(APP):].strip(".").replace(".", "-") or "app"} {os.environ.get("GITHUB_RUN_ID", int(time.time()))}'
        perfil = api('POST', '/profiles', {'data': {'type': 'profiles',
                     'attributes': {'name': nome, 'profileType': 'IOS_APP_STORE'},
                     'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': bid}},
                                       'certificates': {'data': [{'type': 'certificates', 'id': cert['id']}]}}}})['data']
        estado['perfis'].append(perfil['id'])
        ESTADO.write_text(json.dumps(estado))
        conteudo = base64.b64decode(perfil['attributes']['profileContent'])
        for p in pastas:
            (p / f'{perfil["attributes"]["uuid"]}.mobileprovision').write_bytes(conteudo)
        nomes[ident] = nome
        print('Perfil pronto:', nome)

    with open(os.environ.get('GITHUB_ENV', '/dev/null'), 'a') as f:
        f.write(f'SPOT_PERFIL_APP={nomes[APP]}\nSPOT_PERFIL_WIDGET={nomes[WIDGET]}\nSPOT_PERFIL_AVISO={nomes[AVISO]}\nSPOT_PERFIL_RELOGIO={nomes[RELOGIO]}\nSPOT_PERFIL_RELOGIO_WIDGET={nomes[RELOGIO_WIDGET]}\nSPOT_KEYCHAIN={KEYCHAIN}\n')
    pathlib.Path('export.plist').write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>upload</string>
<key>teamID</key><string>{os.environ["APPLE_TEAM_ID"].strip()}</string>
<key>signingStyle</key><string>manual</string>
<key>signingCertificate</key><string>Apple Distribution</string>
<key>provisioningProfiles</key><dict>
<key>{APP}</key><string>{nomes[APP]}</string>
<key>{WIDGET}</key><string>{nomes[WIDGET]}</string>
<key>{AVISO}</key><string>{nomes[AVISO]}</string>
<key>{RELOGIO}</key><string>{nomes[RELOGIO]}</string>
<key>{RELOGIO_WIDGET}</key><string>{nomes[RELOGIO_WIDGET]}</string>
</dict>
<key>uploadSymbols</key><true/>
</dict></plist>
''')


def limpar():
    if not ESTADO.exists():
        print('Nada para limpar')
        return
    estado = json.loads(ESTADO.read_text())
    for pid in estado.get('perfis', []):
        api('DELETE', f'/profiles/{pid}', ok=(200, 204, 404))
    if estado.get('cert'):
        api('DELETE', f'/certificates/{estado["cert"]}', ok=(200, 204, 404))
    subprocess.run(['security', 'delete-keychain', KEYCHAIN])
    print('Certificado temporário revogado e perfis apagados')


if __name__ == '__main__':
    {'preparar': preparar, 'limpar': limpar}[sys.argv[1]]()
