import { Platform } from 'react-native';
import { Appointment, AppointmentStatus } from '../types';

const STATUS_LABELS: Record<AppointmentStatus, string> = {
    programada: 'Programada',
    en_sala: 'En Sala de Espera',
    en_atencion: 'En Atención',
    finalizada: 'Finalizada',
    cancelada: 'Cancelada',
    ausente: 'Ausente',
};

function sanitizeCsvCell(value: string): string {
    const escaped = value.replace(/"/g, '""');
    return `"${escaped}"`;
}

/**
 * Genera y descarga un archivo CSV compatible con Excel con el cierre de jornada clínico.
 */
export function exportDailyAppointmentsCsv(
    appointments: Appointment[],
    date: string
): { exportedCount: number } {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
        return { exportedCount: 0 };
    }

    const total = appointments.length;
    const finalizadas = appointments.filter((a) => a.status === 'finalizada').length;
    const ausentes = appointments.filter((a) => a.status === 'ausente').length;
    const canceladas = appointments.filter((a) => a.status === 'cancelada').length;
    const pendientes = appointments.filter(
        (a) => a.status === 'programada' || a.status === 'en_sala' || a.status === 'en_atencion'
    ).length;
    const mostrador = appointments.filter((a) => a.isWalkIn).length;
    const webApp = total - mostrador;

    const sorted = [...appointments].sort((a, b) => {
        const timeCompare = a.startTime.localeCompare(b.startTime);
        return timeCompare !== 0 ? timeCompare : a.ticketNumber - b.ticketNumber;
    });

    const rows: string[] = [
        ['REPORTE DE CIERRE DE JORNADA - CLINICAGO', date].map(sanitizeCsvCell).join(','),
        [
            `Total Citas: ${total}`,
            `Finalizadas: ${finalizadas}`,
            `Pendientes/Activas: ${pendientes}`,
            `Ausentes: ${ausentes}`,
            `Canceladas: ${canceladas}`,
            `Mostrador: ${mostrador}`,
            `Web/App: ${webApp}`,
        ]
            .map(sanitizeCsvCell)
            .join(','),
        '',
        [
            'Ticket',
            'Fecha',
            'Hora',
            'Paciente',
            'Especialidad',
            'Profesional',
            'Consultorio',
            'Origen',
            'Estado',
        ]
            .map(sanitizeCsvCell)
            .join(','),
    ];

    for (const item of sorted) {
        rows.push(
            [
                item.ticketCode,
                item.date,
                item.startTime,
                item.patientName,
                item.specialtyLabel,
                item.specialistName,
                item.clinicRoom,
                item.isWalkIn ? 'Mostrador' : 'Web / App',
                STATUS_LABELS[item.status] ?? item.status,
            ]
                .map(sanitizeCsvCell)
                .join(',')
        );
    }

    // BOM UTF-8 (\uFEFF) para que Excel reconozca tildes y ñ automáticamente
    const csvContent = '\uFEFF' + rows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ClinicaGo_Cierre_${date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return { exportedCount: total };
}