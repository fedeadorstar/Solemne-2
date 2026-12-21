from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Proyecto


class ProyectoAPITests(APITestCase):
    def test_crear_y_listar(self):
        url = reverse("proyectos")
        datos = {
            "nombre": "Sitio web",
            "descripcion": "Portafolio",
            "estado": "en_progreso",
            "prioridad": "alta",
            "fecha_entrega": "2027-01-15",
        }
        respuesta = self.client.post(url, datos, format="json")
        self.assertEqual(respuesta.status_code, 201)
        esperado = {"id": Proyecto.objects.get().pk, **datos}
        self.assertEqual(respuesta.json(), esperado)

        listado = self.client.get(url)
        self.assertEqual(listado.status_code, 200)
        self.assertEqual(listado.json(), [esperado])

    def test_valores_iniciales(self):
        datos = {"nombre": "Diseño", "fecha_entrega": "2027-01-15"}
        respuesta = self.client.post(reverse("proyectos"), datos, format="json")
        self.assertEqual(respuesta.status_code, 201)
        self.assertEqual(respuesta.json()["estado"], "pendiente")
        self.assertEqual(respuesta.json()["prioridad"], "media")
        self.assertEqual(respuesta.json()["descripcion"], "")

    def test_rechaza_datos_invalidos(self):
        for campo, valor in [
            ("nombre", " "),
            ("estado", "cancelado"),
            ("prioridad", "urgente"),
            ("fecha_entrega", None),
            ("fecha_entrega", "2027-02-29"),
            ("fecha_entrega", "15/01/2027"),
            ("fecha_entrega", "20270115"),
        ]:
            with self.subTest(campo=campo, valor=valor):
                datos = {"nombre": "Diseño", "fecha_entrega": "2027-01-15"}
                if valor is None:
                    del datos[campo]
                else:
                    datos[campo] = valor
                respuesta = self.client.post(reverse("proyectos"), datos, format="json")
                self.assertEqual(respuesta.status_code, 400)
                self.assertIn(campo, respuesta.json())
                self.assertFalse(Proyecto.objects.exists())

    def test_editar_y_volver_a_listar(self):
        proyecto = Proyecto.objects.create(
            nombre="Web", estado="en_progreso", fecha_entrega="2027-01-15"
        )
        url = reverse("editar-proyecto", args=[proyecto.pk])
        cambios = {
            "nombre": "Portal", "descripcion": "Inicio",
            "prioridad": "alta", "fecha_entrega": "2027-02-01",
        }
        respuesta = self.client.patch(url, {
            **cambios, "estado": "completado", "id": 999,
        }, format="json")
        esperado = {**cambios, "id": proyecto.pk, "estado": "en_progreso"}
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json(), esperado)
        self.assertEqual(self.client.get(reverse("proyectos")).json(), [esperado])

    def test_edicion_parcial_y_validacion(self):
        proyecto = Proyecto.objects.create(nombre="Web", fecha_entrega="2027-01-15")
        url = reverse("editar-proyecto", args=[proyecto.pk])
        datos = {"nombre": " ", "prioridad": "urgente", "fecha_entrega": "20270115"}
        respuesta = self.client.patch(url, datos, format="json")
        self.assertEqual(respuesta.status_code, 400)
        self.assertEqual(set(respuesta.json()), set(datos))
        respuesta = self.client.patch(url, {"descripcion": "Inicio"}, format="json")
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json()["nombre"], "Web")
        self.assertEqual(respuesta.json()["descripcion"], "Inicio")


class ProyectoEstadoAPITests(APITestCase):
    def setUp(self):
        self.datos = {
            "nombre": "Sitio",
            "descripcion": "Portafolio",
            "prioridad": "alta",
            "fecha_entrega": "2027-01-15",
        }
        self.proyecto = Proyecto.objects.create(**self.datos)
        self.url = reverse("estado-proyecto", args=[self.proyecto.pk])

    def test_transiciones_persisten_y_conservan_los_demas_campos(self):
        for estado in ("en_progreso", "completado", "en_progreso"):
            with self.subTest(estado=estado):
                respuesta = self.client.patch(self.url, {"estado": estado}, format="json")
                self.assertEqual(respuesta.status_code, 200)
                esperado = {"id": self.proyecto.pk, "estado": estado, **self.datos}
                self.assertEqual(respuesta.json(), esperado)
                self.assertEqual(self.client.get(reverse("proyectos")).json(), [esperado])

    def test_rechaza_transicion_invalida_y_estado_ausente_o_desconocido(self):
        for payload in ({}, {"estado": "desconocido"}, {"estado": "completado"}, {"estado": "pendiente"}):
            with self.subTest(payload=payload):
                respuesta = self.client.patch(self.url, payload, format="json")
                self.assertEqual(respuesta.status_code, 400)
                self.assertTrue(respuesta.json()["estado"])
        self.proyecto.refresh_from_db()
        self.assertEqual(self.proyecto.estado, "pendiente")

    def test_proyecto_inexistente(self):
        url = reverse("estado-proyecto", args=[self.proyecto.pk + 1])
        self.assertEqual(self.client.patch(url, {"estado": "en_progreso"}, format="json").status_code, 404)
