import { useEffect, useState, useCallback } from "react";
import { supabase } from "../../lib/supabase/client";
import { useAuth } from "../../contexts/AuthContext";
import { Calendar as BigCalendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const DnDCalendar = withDragAndDrop(BigCalendar);

export default function CalendarPage() {
  const { profile } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = useCallback(async () => {
    if (!profile?.clinics?.id) return;
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*, patients(full_name)')
        .eq('clinic_id', profile.clinics.id)
        .order('starts_at', { ascending: true });

      if (error) throw error;
      
      const formattedEvents = (data || []).map(apt => ({
        id: apt.id,
        title: `${apt.patients?.full_name || 'Patient'} - ${apt.service_type?.replace('_', ' ') || 'General'}`,
        start: new Date(apt.starts_at),
        end: new Date(apt.ends_at),
        resourceId: apt.provider_id,
        data: apt
      }));
      
      setEvents(formattedEvents);
    } catch (err) {
      console.error("Failed to load appointments:", err);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const onEventDrop = async ({ event, start, end }: any) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ 
          starts_at: start.toISOString(), 
          ends_at: end.toISOString() 
        })
        .eq('id', event.id);
        
      if (error) throw error;
      
      setEvents(prev => prev.map(evt => 
        evt.id === event.id ? { ...evt, start, end } : evt
      ));
    } catch (err) {
      console.error("Failed to reschedule appointment", err);
      // Revert optimism if needed or just refetch
      fetchAppointments();
    }
  };

  const onEventResize = async ({ event, start, end }: any) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ 
          starts_at: start.toISOString(), 
          ends_at: end.toISOString() 
        })
        .eq('id', event.id);
        
      if (error) throw error;
      
      setEvents(prev => prev.map(evt => 
        evt.id === event.id ? { ...evt, start, end } : evt
      ));
    } catch (err) {
      console.error("Failed to resize appointment", err);
      fetchAppointments();
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center flex-shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Calendar</h1>
      </div>
      
      <div className="bg-white rounded-xl border shadow-sm p-4 flex-1 min-h-[600px]">
        {loading ? (
          <div className="flex items-center justify-center h-full text-slate-400">Loading calendar...</div>
        ) : (
          <DnDCalendar
            localizer={localizer}
            events={events}
            startAccessor={(event: any) => event.start}
            endAccessor={(event: any) => event.end}
            style={{ height: '100%' }}
            defaultView={Views.WEEK}
            views={['day', 'week', 'month']}
            onEventDrop={onEventDrop}
            onEventResize={onEventResize}
            resizable
            selectable
            step={15}
            timeslots={4}
            popup
            eventPropGetter={(event: any) => {
              const bg = event.data?.status === 'confirmed' ? '#3b82f6' : 
                         event.data?.status === 'completed' ? '#10b981' : 
                         event.data?.status === 'rescheduled' ? '#f59e0b' : '#64748b';
              return {
                style: {
                  backgroundColor: bg,
                  borderRadius: '6px',
                  border: 'none',
                  opacity: 0.9,
                  color: 'white',
                  fontWeight: 500,
                  fontSize: '12px'
                }
              };
            }}
          />
        )}
      </div>
    </div>
  );
}