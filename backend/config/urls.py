from django.urls import path
from rest_framework.decorators import api_view
from rest_framework.response import Response

from proyectos.views import (
    EntregablesView, EntregableEstadoView, ProyectoEdicionView, ProyectoEstadoView, ProyectoListCreateView,
)


@api_view(["GET"])
def health(request):
    return Response({"status": "ok"})


urlpatterns = [
    path("api/health/", health, name="health"),
    path("api/proyectos/", ProyectoListCreateView.as_view(), name="proyectos"),
    path("api/proyectos/<int:pk>/entregables/", EntregablesView.as_view(), name="entregables"),
    path("api/proyectos/<int:pk>/entregables/<int:entregable_id>/", EntregableEstadoView.as_view(), name="entregable"),
    path("api/proyectos/<int:pk>/", ProyectoEdicionView.as_view(), name="editar-proyecto"),
    path("api/proyectos/<int:pk>/estado/", ProyectoEstadoView.as_view(), name="estado-proyecto"),
]
