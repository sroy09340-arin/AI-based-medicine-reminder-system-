from rest_framework import viewsets
from .models import Medicine
from .serializers import MedicineSerializer
class MedicineViewSet(viewsets.ModelViewSet):
    serializer_class = MedicineSerializer
    def get_queryset(self): return Medicine.objects.filter(user=self.request.user).order_by('-created_at')
    def perform_create(self, serializer): serializer.save(user=self.request.user)
