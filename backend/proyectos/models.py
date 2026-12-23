from django.db import models


class Proyecto(models.Model):
    class Estado(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        EN_PROGRESO = "en_progreso", "En progreso"
        COMPLETADO = "completado", "Completado"

    class Prioridad(models.TextChoices):
        BAJA = "baja", "Baja"
        MEDIA = "media", "Media"
        ALTA = "alta", "Alta"

    nombre = models.CharField(max_length=200)
    descripcion = models.TextField(blank=True)
    estado = models.CharField(max_length=11, choices=Estado.choices, default=Estado.PENDIENTE)
    prioridad = models.CharField(max_length=5, choices=Prioridad.choices, default=Prioridad.MEDIA)
    fecha_entrega = models.DateField()

    def __str__(self):
        return self.nombre

    def avance_entregables(self):
        items = list(self.entregables.all())
        if not items:
            return 0
        completados = sum(item.completado for item in items)
        return int(completados * 100 / len(items) + 0.5)


class Entregable(models.Model):
    proyecto = models.ForeignKey(Proyecto, related_name="entregables", on_delete=models.CASCADE)
    nombre = models.CharField(max_length=200)
    completado = models.BooleanField(default=False)

    def __str__(self):
        return self.nombre
