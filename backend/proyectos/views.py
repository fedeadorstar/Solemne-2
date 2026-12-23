from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import ListCreateAPIView, UpdateAPIView

from .models import Entregable, Proyecto
from .serializers import (
    EntregableSerializer, EntregableEstadoSerializer, ProyectoEdicionSerializer,
    ProyectoEstadoSerializer, ProyectoSerializer,
)


class ProyectoListCreateView(ListCreateAPIView):
    queryset = Proyecto.objects.prefetch_related("entregables").order_by("id")
    serializer_class = ProyectoSerializer


class ProyectoEdicionView(UpdateAPIView):
    http_method_names = ["patch", "options"]
    queryset = Proyecto.objects.all()
    serializer_class = ProyectoEdicionSerializer


class ProyectoEstadoView(APIView):
    transiciones = {
        Proyecto.Estado.PENDIENTE: Proyecto.Estado.EN_PROGRESO,
        Proyecto.Estado.EN_PROGRESO: Proyecto.Estado.COMPLETADO,
        Proyecto.Estado.COMPLETADO: Proyecto.Estado.EN_PROGRESO,
    }

    def patch(self, request, pk):
        proyecto = get_object_or_404(Proyecto, pk=pk)
        serializer = ProyectoEstadoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        estado = serializer.validated_data["estado"]
        if self.transiciones.get(proyecto.estado) != estado:
            raise ValidationError({"estado": ["Esta transición de estado no está permitida."]})

        actualizados = Proyecto.objects.filter(pk=pk, estado=proyecto.estado).update(estado=estado)
        if not actualizados:
            get_object_or_404(Proyecto, pk=pk)
            raise ValidationError({"estado": ["El estado cambió. Recarga el listado e inténtalo de nuevo."]})

        proyecto.refresh_from_db()
        return Response(ProyectoSerializer(proyecto).data)


class EntregablesView(APIView):
    def get(self, request, pk):
        proyecto = get_object_or_404(Proyecto, pk=pk)
        return Response(EntregableSerializer(proyecto.entregables.order_by("id"), many=True).data)

    def post(self, request, pk):
        proyecto = get_object_or_404(Proyecto, pk=pk)
        serializer = EntregableSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(proyecto=proyecto)
        return Response({**serializer.data, "avance_entregables": proyecto.avance_entregables()}, status=201)


class EntregableEstadoView(APIView):
    def patch(self, request, pk, entregable_id):
        item = get_object_or_404(Entregable, proyecto_id=pk, pk=entregable_id)
        serializer = EntregableEstadoSerializer(item, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({**serializer.data, "avance_entregables": item.proyecto.avance_entregables()})
