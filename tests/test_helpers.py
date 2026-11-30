from helpers import normalizar_isbn, normalizar_rut

def test_normalizar_isbn_sin_guiones():
    assert normalizar_isbn("9780307474728") == "9780307474728"
    
def test_normalizar_isbn_con_guiones():
    assert normalizar_isbn("978-0-307-47472-8") == "9780307474728"
    
def test_normalizar_isbn_con_espacios():
    assert normalizar_isbn("  9780307474728  ") == "9780307474728"
    
def test_normalizar_isbn_con_espacios_internos():
    assert normalizar_isbn("9 7 8 0 3 0 7 4 7 4 7 2 8") == "9780307474728"
    
def test_normalizar_isbn_solo_con_espacios():
    assert normalizar_isbn("    ") is None
    
def test_normalizar_isbn_none():
    assert normalizar_isbn(None) is None

def test_normalizar_isbn_vacio():
    assert normalizar_isbn("") is None
    
def test_normalizar_rut_none():
    assert normalizar_rut(None) is None
    
def test_normalizar_rut_numero():
    assert normalizar_rut(123456789) is None

def test_normalizar_rut_boolean():
    assert normalizar_rut(True) is None

def test_normalizar_rut_vacio():
    assert normalizar_rut("") is None
    
def test_normalizar_rut_invalido():
    assert normalizar_rut("12.2D4.567-k") is None
    
def test_normalizar_rut_digito_verificador_invalido():
    assert normalizar_rut("12.234.567-f") is None
    
def test_normalizar_rut_formato():
    assert normalizar_rut("12.345.678-9") is None
    
def test_normalizar_rut_k():
    assert normalizar_rut("20.000.003-K") == "20000003K"
    
def test_normalizar_rut_0():
    assert normalizar_rut("20.000.008-0") == "200000080"
    
def test_normalizar_rut_con_guion():
    assert normalizar_rut("15.246.092-9") == "152460929"
    
def test_normalizar_rut_con_espacios():
    assert normalizar_rut("15 246 092 9") == "152460929"
    
def test_normalizar_rut_con_espacios_exteriores():
    assert normalizar_rut("   15.246.092-9   ") == "152460929"
    
def test_normalizar_rut_sin_guion():
    assert normalizar_rut("15.246.0929") == "152460929"
    
def test_normalizar_rut_sin_puntos():
    assert normalizar_rut("15246092-9") == "152460929"
    
def test_normalizar_rut_con_minusculas():
    assert normalizar_rut("20.000.003-k") == "20000003K"