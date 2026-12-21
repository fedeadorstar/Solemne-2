from rest_framework import serializers

from .models import Proyecto


class FechaEntregaField(serializers.DateField):
    def to_internal_value(self, data):
        fecha = super().to_internal_value(data)
        if data != fecha.isoformat():
            raise serializers.ValidationError("Usa el formato YYYY-MM-DD.")
        return fecha


class ProyectoSerializer(serializers.ModelSerializer):
    fecha_entrega = FechaEntregaField()

    class Meta:
        model = Proyecto
        fields = ("id", "nombre", "descripcion", "estado", "prioridad", "fecha_entrega")


class ProyectoEdicionSerializer(ProyectoSerializer):
    class Meta(ProyectoSerializer.Meta):
        read_only_fields = ("id", "estado")
