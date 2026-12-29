from django.conf import settings
from django.db import models
from medicines.models import Medicine
class Reminder(models.Model):
    DAYS = [('MON','Monday'),('TUE','Tuesday'),('WED','Wednesday'),('THU','Thursday'),('FRI','Friday'),('SAT','Saturday'),('SUN','Sunday')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reminders')
    medicine = models.ForeignKey(Medicine, on_delete=models.CASCADE, related_name='reminders')
    scheduled_time = models.TimeField()
    days = models.JSONField(default=list, blank=True, help_text='Example: ["MON", "WED", "FRI"]')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self): return f'{self.medicine.name} at {self.scheduled_time}'
class DoseLog(models.Model):
    STATUS = [('TAKEN','Taken'),('MISSED','Missed'),('SKIPPED','Skipped')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='dose_logs')
    reminder = models.ForeignKey(Reminder, on_delete=models.CASCADE, related_name='dose_logs')
    scheduled_for = models.DateTimeField()
    status = models.CharField(max_length=10, choices=STATUS, default='TAKEN')
    note = models.CharField(max_length=255, blank=True)
    recorded_at = models.DateTimeField(auto_now_add=True)
    class Meta: ordering = ['-scheduled_for']
