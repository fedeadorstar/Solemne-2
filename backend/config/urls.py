from django.urls import path
from rest_framework.decorators import api_view
from rest_framework.response import Response

from proyectos.views import ProyectoListCreateView


@api_view(["GET"])
def health(request):
    return Response({"status": "ok"})


urlpatterns = [
    path("api/health/", health, name="health"),
    path("api/proyectos/", ProyectoListCreateView.as_view(), name="proyectos"),
]
