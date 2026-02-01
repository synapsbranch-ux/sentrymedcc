with open('test_out.txt', 'rb') as f:
    content = f.read().decode('utf-16')
    print(content)
