# Celular 3D (iPhone) usado en el video, hecho en Blender. Extraído de escena2.py: depende de las ayudas slab/plane/empty de ese archivo.
SW, SH = 7.2, 7.2 * 2673 / 1170
T = lambda f: os.path.join(BASE, 'telefono', f)
C = lambda f: os.path.join(BASE, 'capas', f)
J = lambda *p: os.path.join(PUB, *p)
PHONES = []
def phone(name, screen, loc, parent=None):
    root = empty(name, loc, parent)
    slab(name + '_cuerpo', SW + .5, SH + .5, 1.22, .85, metal, root)
    slab(name + '_marco', SW + .26, SH + .26, 1.1, .875, black, root)
    s = plane(name + '_pantalla', T(screen), SW, SH, (0, -.452, 0), root, radius=.95)
    plane(name + '_isla', None, 2.15, .62, (0, -.462, SH/2 - .55), root, color=(0, 0, 0, 1), radius=.3)
    for i, (x, z, h) in enumerate(((-1, 3.6, 1.1), (-1, 2.1, 1.1), (1, 2.8, 1.8))):
        b = slab(f'{name}_boton{i}', .2, h, .08, .35, metal, root); b.location = (x * (SW/2 + .29), 0, z)
    root['screen'] = s.name; PHONES.append(root)
    return root
