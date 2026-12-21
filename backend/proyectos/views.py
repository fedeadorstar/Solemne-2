from rest_framework.generics import ListCreateAPIView, UpdateAPIView

from .models import Proyecto
from .serializers import ProyectoEdicionSerializer, ProyectoSerializer


class ProyectoListCreateView(ListCreateAPIView):
    queryset = Proyecto.objects.order_by("id")
    serializer_class = ProyectoSerializer


class ProyectoEdicionView(UpdateAPIView):
    http_method_names = ["patch", "options"]
    queryset = Proyecto.objects.all()
    serializer_class = ProyectoEdicionSerializer
