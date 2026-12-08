import { Platform } from 'react-native';
import { Appointment } from '../types';

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Abre una vista compacta formato ticket térmico (80mm) y lanza el diálogo de impresión.
 */
export function printAppointmentTicket(appointment: Appointment): void {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const printWindow = window.open('', '_blank', 'width=380,height=640');
    if (!printWindow) return;

    const issuedAt = new Date().toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit',
    });

    const originLabel = appointment.isWalkIn ? 'EMISIÓN EN MOSTRADOR' : 'RESERVA WEB / APP';

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Ticket ${escapeHtml(appointment.ticketCode)} - ClínicaGo</title>
  <style>
    @page {
      size: 80mm auto;
      margin: 4mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      width: 72mm;
      margin: 0 auto;
      padding: 8px 4px;
      background: #ffffff;
    }
    .header {
      text-align: center;
      border-bottom: 1.5px dashed #334155;
      padding-bottom: 10px;
      margin-bottom: 10px;
    }
    .brand {
      font-size: 18px;
      font-weight: 900;
      letter-spacing: 0.5px;
    }
    .subtitle {
      font-size: 11px;
      color: #475569;
      margin-top: 2px;
    }
    .ticket-box {
      text-align: center;
      border: 2px solid #0f172a;
      border-radius: 8px;
      padding: 10px 6px;
      margin-bottom: 12px;
    }
    .ticket-eyebrow {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1px;
      color: #334155;
    }
    .ticket-code {
      font-size: 34px;
      font-weight: 900;
      line-height: 1.15;
      margin-top: 2px;
    }
    .origin-badge {
      display: inline-block;
      margin-top: 4px;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: #e2e8f0;
    }
    .details {
      font-size: 12px;
      line-height: 1.45;
      border-bottom: 1.5px dashed #334155;
      padding-bottom: 10px;
      margin-bottom: 10px;
    }
    .row {
      margin-bottom: 6px;
    }
    .label {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      color: #475569;
      display: block;
    }
    .value {
      font-size: 13px;
      font-weight: 700;
    }
    .footer {
      text-align: center;
      font-size: 11px;
      color: #334155;
      line-height: 1.4;
    }
    .timestamp {
      margin-top: 6px;
      font-size: 10px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">ClínicaGo</div>
    <div class="subtitle">Comprobante de Atención Ambulatoria</div>
  </div>

  <div class="ticket-box">
    <div class="ticket-eyebrow">SU TURNO</div>
    <div class="ticket-code">${escapeHtml(appointment.ticketCode)}</div>
    <div class="origin-badge">${originLabel}</div>
  </div>

  <div class="details">
    <div class="row">
      <span class="label">Paciente</span>
      <span class="value">${escapeHtml(appointment.patientName)}</span>
    </div>
    <div class="row">
      <span class="label">Especialidad</span>
      <span class="value">${escapeHtml(appointment.specialtyLabel)}</span>
    </div>
    <div class="row">
      <span class="label">Profesional</span>
      <span class="value">${escapeHtml(appointment.specialistName)}</span>
    </div>
    <div class="row">
      <span class="label">Consultorio / Ambiente</span>
      <span class="value">${escapeHtml(appointment.clinicRoom)}</span>
    </div>
    <div class="row">
      <span class="label">Fecha y Hora Programada</span>
      <span class="value">${escapeHtml(appointment.date)} • ${escapeHtml(appointment.startTime)}</span>
    </div>
  </div>

  <div class="footer">
    Por favor permanezca atento a la pantalla de sala de espera.
    <div class="timestamp">Impreso: ${escapeHtml(appointment.date)} ${escapeHtml(issuedAt)}</div>
  </div>

  <script>
    window.onload = function () {
      window.focus();
      window.print();
    };
  </script>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
}