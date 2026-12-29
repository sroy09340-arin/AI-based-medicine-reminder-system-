from rest_framework.routers import DefaultRouter
from .views import ReminderViewSet, DoseLogViewSet
router = DefaultRouter()
router.register('schedules', ReminderViewSet, basename='reminder')
router.register('logs', DoseLogViewSet, basename='dose-log')
urlpatterns = router.urls
