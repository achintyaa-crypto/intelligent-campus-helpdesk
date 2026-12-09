import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, CheckCircle, Flame } from 'lucide-react';

export const SLATimerBadge = ({
  deadline,
  isBreached = false,
  completedAt = null,
  createdAt = null,
  type = 'resolution', // 'response' or 'resolution'
}) => {
  const [timeLeft, setTimeLeft] = useState('');
  const [urgencyClass, setUrgencyClass] = useState('sla-badge-good');

  useEffect(() => {
    // If already completed
    if (completedAt && createdAt) {
      const durationMs = new Date(completedAt).getTime() - new Date(createdAt).getTime();
      const minutes = Math.floor(durationMs / (1000 * 60));
      const hours = Math.floor(minutes / 60);
      const formatted = hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;

      if (isBreached) {
        setTimeLeft(`Breached (${formatted})`);
        setUrgencyClass('sla-badge-breached');
      } else {
        setTimeLeft(`Met SLA (${formatted})`);
        setUrgencyClass('sla-badge-good');
      }
      return;
    }

    if (!deadline) {
      setTimeLeft('No SLA');
      setUrgencyClass('sla-badge-good');
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const target = new Date(deadline).getTime();
      const diff = target - now;

      if (diff <= 0 || isBreached) {
        setTimeLeft('SLA Breached');
        setUrgencyClass('sla-badge-breached');
        return;
      }

      const totalMinutes = Math.floor(diff / (1000 * 60));
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      const seconds = Math.floor((diff / 1000) % 60);

      if (hours > 24) {
        const days = Math.floor(hours / 24);
        setTimeLeft(`${days}d ${hours % 24}h left`);
        setUrgencyClass('sla-badge-good');
      } else if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m left`);
        setUrgencyClass(hours < 2 ? 'sla-badge-warning' : 'sla-badge-good');
      } else {
        setTimeLeft(`${minutes}m ${seconds}s left`);
        setUrgencyClass(minutes < 30 ? 'sla-badge-warning' : 'sla-badge-good');
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [deadline, isBreached, completedAt, createdAt]);

  return (
    <span className={`sla-badge ${urgencyClass}`}>
      {urgencyClass === 'sla-badge-breached' ? (
        <AlertTriangle size={12} />
      ) : urgencyClass === 'sla-badge-warning' ? (
        <Flame size={12} />
      ) : completedAt ? (
        <CheckCircle size={12} />
      ) : (
        <Clock size={12} />
      )}
      <span>
        {type === 'response' ? 'Resp: ' : 'Res: '}
        {timeLeft}
      </span>
    </span>
  );
};

export default SLATimerBadge;
