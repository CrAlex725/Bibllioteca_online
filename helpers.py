def normalizar_isbn(isbn):
    if not isbn:
        return None
    limpio = isbn.replace("-","").replace(" ","").strip()
    return limpio if limpio else None

def normalizar_rut(rut):
    if not isinstance(rut, str):
        return None
    
    limpio = rut.replace("-", "").replace(".", "").replace(" ", "").strip().upper()
    
    if len(limpio) < 8 or len(limpio) > 9:
        return None
    
    cuerpo = limpio[:-1]
    digito_verificador = limpio[-1]
    
    if not all("0" <= c <= "9" for c in cuerpo):
        return None
    
    if digito_verificador not in "0123456789K":
        return None
    
    inter = 2
    suma = []
    cu = [int(c) for c in cuerpo]
    for e in reversed(cu):
        valor = e * inter
        suma.append(valor)
        
        inter += 1
        if inter > 7:
            inter = 2
    
    resultado = sum(suma)
    resul_div = resultado % 11
    
    resta = 11-resul_div
    
    if resta == 11:
        digito = "0"
        
    elif resta == 10:
        digito = "K"
    
    else:
        digito = str(resta)
        
    if digito_verificador != digito:
        return None
        
    return limpio