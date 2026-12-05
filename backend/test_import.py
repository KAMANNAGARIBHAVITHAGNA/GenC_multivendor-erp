import urllib.request, json
req = urllib.request.Request('https://genc-erp-system.onrender.com/api/v1/auth/login', data=json.dumps({'email':'admin@genc.com','password':'admin'}).encode(), headers={'Content-Type': 'application/json'})
try:
    urllib.request.urlopen(req)
except Exception as e:
    print(e.read().decode())
