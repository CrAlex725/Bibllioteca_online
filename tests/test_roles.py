def test_listar_roles(client, app):
    from models import Rol, db
    with app.app_context():
        db.session.add(Rol(name='lector'))
        db.session.add(Rol(name='asistente'))
        db.session.commit()

    response = client.get('/roles')
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, list)
    assert len(data) == 2
    assert all('id' in r and 'name' in r for r in data)