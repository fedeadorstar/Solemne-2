from rest_framework.generics import ListCreateAPIView

from .models import Proyecto
from .serializers import ProyectoSerializer


class ProyectoListCreateView(ListCreateAPIView):
    queryset = Proyecto.objects.order_by("id")
    serializer_class = ProyectoSerializer
