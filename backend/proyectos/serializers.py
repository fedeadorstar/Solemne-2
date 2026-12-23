from rest_framework import serializers

from .models import Entregable, Proyecto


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
        fields = ("id", "nombre", "descripcion", "estado", "prioridad", "fecha_entrega", "avance_entregables")


class EntregableSerializer(serializers.ModelSerializer):
    class Meta:
        model = Entregable
        fields = ("id", "nombre", "completado")
        read_only_fields = ("completado",)


class EntregableEstadoSerializer(EntregableSerializer):
    completado = serializers.BooleanField(required=True)

    class Meta(EntregableSerializer.Meta):
        read_only_fields = ("nombre",)


class ProyectoEdicionSerializer(ProyectoSerializer):
    class Meta(ProyectoSerializer.Meta):
        read_only_fields = ("id", "estado")

    def update(self, instance, validated_data):
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if validated_data:
            instance.save(update_fields=validated_data.keys())
        return instance


class ProyectoEstadoSerializer(serializers.Serializer):
    estado = serializers.ChoiceField(
        choices=Proyecto.Estado.choices,
        error_messages={
            "required": "Indica el estado.",
            "null": "Indica el estado.",
            "invalid_choice": "El estado indicado no es válido.",
        },
    )
