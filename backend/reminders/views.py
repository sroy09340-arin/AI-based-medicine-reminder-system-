from rest_framework import viewsets
from .models import Reminder, DoseLog
from .serializers import ReminderSerializer, DoseLogSerializer
class ReminderViewSet(viewsets.ModelViewSet):
    serializer_class = ReminderSerializer
    def get_queryset(self): return Reminder.objects.filter(user=self.request.user).select_related('medicine').order_by('scheduled_time')
    def perform_create(self, serializer): serializer.save(user=self.request.user)
class DoseLogViewSet(viewsets.ModelViewSet):
    serializer_class = DoseLogSerializer
    http_method_names = ['get','post','head','options']
    def get_queryset(self): return DoseLog.objects.filter(user=self.request.user).select_related('reminder','reminder__medicine')
    def perform_create(self, serializer): serializer.save(user=self.request.user)
