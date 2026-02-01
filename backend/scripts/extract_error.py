with open('test_out.txt', 'rb') as f:
    content = f.read().decode('utf-16')
    for line in content.splitlines():
        if "sqlalchemy.exc.DataError" in line or "LINE 1:" in line or "WHERE patients.tenant_id" in line:
            print(line)
