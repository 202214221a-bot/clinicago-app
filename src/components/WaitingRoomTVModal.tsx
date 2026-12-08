import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { theme } from '../theme/tokens';
import { Appointment, Specialist } from '../types';
import { AppIcon } from './AppIcon';
import { ClinicaGoLogo } from './ClinicaGoLogo';

export interface WaitingRoomTVModalProps {
    visible: boolean;
    onClose: () => void;
    appointments: Appointment[];
    specialists: Specialist[];
    date: string;
}

/**
 * Reproduce un timbre agradable de dos tonos (ding-dong) en navegadores web
 * cada vez que un nuevo paciente pasa a estado 'en_atencion'.
 */
function playClinicChime(): void {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
        const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        // Primer tono (Mi5 - 659.25 Hz)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(659.25, now);
        gain1.gain.setValueAtTime(0.001, now);
        gain1.gain.exponentialRampToValueAtTime(0.22, now + 0.04);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.58);

        // Segundo tono (Do5 - 523.25 Hz)
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(523.25, now + 0.32);
        gain2.gain.setValueAtTime(0.001, now + 0.32);
        gain2.gain.exponentialRampToValueAtTime(0.24, now + 0.36);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.32);
        osc2.stop(now + 1.2);
    } catch {
        // Silenciar si el navegador bloquea autoplay sin interacción previa
    }
}

function getCurrentClock(): string {
    const now = new Date();
    return now.toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}

export function WaitingRoomTVModal({
    visible,
    onClose,
    appointments,
    specialists,
    date,
}: WaitingRoomTVModalProps): React.JSX.Element {
    const [clock, setClock] = useState<string>(() => getCurrentClock());
    const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
    const [selectedSpecialistId, setSelectedSpecialistId] = useState<string | null>(null);
    const [highlightedId, setHighlightedId] = useState<string | null>(null);

    const knownServingIdsRef = useRef<Set<string>>(new Set());
    const initializedRef = useRef<boolean>(false);

    // Reloj digital en tiempo real
    useEffect(() => {
        if (!visible) return;
        const timer = setInterval(() => {
            setClock(getCurrentClock());
        }, 1000);
        return () => clearInterval(timer);
    }, [visible]);

    const filteredAppointments = useMemo(() => {
        if (!selectedSpecialistId) return appointments;
        return appointments.filter((item) => item.specialistId === selectedSpecialistId);
    }, [appointments, selectedSpecialistId]);

    const servingNow = useMemo(
        () =>
            filteredAppointments
                .filter((item) => item.status === 'en_atencion')
                .sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis()),
        [filteredAppointments]
    );

    const waitingInRoom = useMemo(
        () =>
            filteredAppointments
                .filter((item) => item.status === 'en_sala')
                .sort((a, b) => {
                    const timeDiff = a.startTime.localeCompare(b.startTime);
                    return timeDiff !== 0 ? timeDiff : a.ticketNumber - b.ticketNumber;
                }),
        [filteredAppointments]
    );

    // Detecta nuevos llamados a consulta para disparar timbre y destello visual
    useEffect(() => {
        if (!visible) {
            initializedRef.current = false;
            knownServingIdsRef.current = new Set();
            return;
        }

        const currentIds = new Set(servingNow.map((item) => item.id));

        if (!initializedRef.current) {
            knownServingIdsRef.current = currentIds;
            initializedRef.current = true;
            return;
        }

        let newestCalledId: string | null = null;
        for (const item of servingNow) {
            if (!knownServingIdsRef.current.has(item.id)) {
                newestCalledId = item.id;
                break;
            }
        }

        knownServingIdsRef.current = currentIds;

        if (newestCalledId) {
            setHighlightedId(newestCalledId);
            if (soundEnabled) {
                playClinicChime();
            }
            const timeout = setTimeout(() => {
                setHighlightedId(null);
            }, 8000);
            return () => clearTimeout(timeout);
        }
    }, [visible, servingNow, soundEnabled]);

    return (
        <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
            <View style={styles.tvRoot}>
                {/* Barra Superior de Sala de Espera */}
                <View style={styles.tvTopBar}>
                    <View style={styles.brandGroup}>
                        <ClinicaGoLogo size="sm" showSubtitle />
                        <View style={styles.tvBadge}>
                            <View style={styles.livePulse} />
                            <Text style={styles.tvBadgeText}>SALA DE ESPERA • {date}</Text>
                        </View>
                    </View>

                    <View style={styles.rightControls}>
                        <View style={styles.clockBox}>
                            <AppIcon name="clock" size={18} color="#38BDF8" />
                            <Text style={styles.clockText}>{clock}</Text>
                        </View>

                        <Pressable
                            style={[styles.controlBtn, soundEnabled && styles.controlBtnActive]}
                            onPress={() => {
                                const next = !soundEnabled;
                                setSoundEnabled(next);
                                if (next) playClinicChime();
                            }}
                        >
                            <AppIcon
                                name="volume"
                                size={16}
                                color={soundEnabled ? '#0F172A' : '#E2E8F0'}
                            />
                            <Text
                                style={[styles.controlBtnText, soundEnabled && styles.controlBtnTextActive]}
                            >
                                {soundEnabled ? 'Timbre Activo' : 'Silenciado'}
                            </Text>
                        </Pressable>

                        <Pressable style={styles.exitBtn} onPress={onClose}>
                            <AppIcon name="close" size={16} color="#F8FAFC" />
                            <Text style={styles.exitBtnText}>Salir TV</Text>
                        </Pressable>
                    </View>
                </View>

                {/* Filtro rápido por consultorio (por si el TV está en un piso específico) */}
                <View style={styles.filterBar}>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filterChipsRow}
                    >
                        <Pressable
                            style={[
                                styles.filterChip,
                                selectedSpecialistId === null && styles.filterChipActive,
                            ]}
                            onPress={() => setSelectedSpecialistId(null)}
                        >
                            <Text
                                style={[
                                    styles.filterChipText,
                                    selectedSpecialistId === null && styles.filterChipTextActive,
                                ]}
                            >
                                Todos los Consultorios
                            </Text>
                        </Pressable>

                        {specialists
                            .filter((s) => s.isActive)
                            .map((spec) => {
                                const active = spec.id === selectedSpecialistId;
                                return (
                                    <Pressable
                                        key={spec.id}
                                        style={[styles.filterChip, active && styles.filterChipActive]}
                                        onPress={() => setSelectedSpecialistId(spec.id)}
                                    >
                                        <Text
                                            style={[
                                                styles.filterChipText,
                                                active && styles.filterChipTextActive,
                                            ]}
                                        >
                                            {spec.clinicRoom} • {spec.specialtyLabel}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                    </ScrollView>
                </View>

                {/* Cuerpo Principal en 2 Columnas */}
                <View style={styles.tvBody}>
                    {/* Columna Izquierda (62%): Turnos Llamados / En Atención */}
                    <View style={styles.mainColumn}>
                        <View style={styles.columnHeader}>
                            <AppIcon name="megaphone" size={22} color="#FACC15" />
                            <Text style={styles.columnTitleYellow}>PASAR A CONSULTORIO</Text>
                        </View>

                        <ScrollView contentContainerStyle={styles.servingList}>
                            {servingNow.length === 0 ? (
                                <View style={styles.emptyServingCard}>
                                    <AppIcon name="tv" size={44} color="#64748B" />
                                    <Text style={styles.emptyServingTitle}>
                                        Sin llamados activos en este momento
                                    </Text>
                                    <Text style={styles.emptyServingSubtitle}>
                                        Por favor permanezca atento a esta pantalla. Su código aparecerá aquí al ser
                                        llamado.
                                    </Text>
                                </View>
                            ) : (
                                servingNow.map((item, idx) => {
                                    const isNewest = item.id === highlightedId || idx === 0;
                                    return (
                                        <View
                                            key={item.id}
                                            style={[
                                                styles.heroTicketCard,
                                                isNewest && styles.heroTicketCardHighlight,
                                            ]}
                                        >
                                            <View style={styles.heroTicketLeft}>
                                                <Text style={styles.heroTicketEyebrow}>TICKET</Text>
                                                <Text style={styles.heroTicketCode}>{item.ticketCode}</Text>
                                            </View>

                                            <View style={styles.heroTicketDivider} />

                                            <View style={styles.heroTicketRight}>
                                                <View style={styles.roomPill}>
                                                    <AppIcon name="map-pin" size={16} color="#0F172A" />
                                                    <Text style={styles.roomPillText}>{item.clinicRoom}</Text>
                                                </View>
                                                <Text style={styles.heroPatientName} numberOfLines={1}>
                                                    {item.patientName}
                                                </Text>
                                                <Text style={styles.heroDoctorText} numberOfLines={1}>
                                                    {item.specialtyLabel} • {item.specialistName}
                                                </Text>
                                            </View>
                                        </View>
                                    );
                                })
                            )}
                        </ScrollView>
                    </View>

                    {/* Columna Derecha (38%): Próximos Turnos en Sala */}
                    <View style={styles.sideColumn}>
                        <View style={styles.columnHeader}>
                            <AppIcon name="users" size={20} color="#38BDF8" />
                            <Text style={styles.columnTitleBlue}>
                                PRÓXIMOS EN SALA ({waitingInRoom.length})
                            </Text>
                        </View>

                        <ScrollView contentContainerStyle={styles.waitingList}>
                            {waitingInRoom.length === 0 ? (
                                <View style={styles.emptyWaitingBox}>
                                    <Text style={styles.emptyWaitingText}>
                                        No hay pacientes en espera en sala.
                                    </Text>
                                </View>
                            ) : (
                                waitingInRoom.map((item, index) => (
                                    <View key={item.id} style={styles.waitingRow}>
                                        <View style={styles.waitingPosition}>
                                            <Text style={styles.waitingPositionText}>{index + 1}</Text>
                                        </View>

                                        <View style={styles.waitingCodeBadge}>
                                            <Text style={styles.waitingCodeText}>{item.ticketCode}</Text>
                                        </View>

                                        <View style={styles.waitingInfo}>
                                            <Text style={styles.waitingPatient} numberOfLines={1}>
                                                {item.patientName}
                                            </Text>
                                            <Text style={styles.waitingMeta} numberOfLines={1}>
                                                {item.clinicRoom} • {item.startTime}
                                            </Text>
                                        </View>
                                    </View>
                                ))
                            )}
                        </ScrollView>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const interactiveCursor = Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {};

const styles = StyleSheet.create({
    tvRoot: {
        flex: 1,
        backgroundColor: '#0B132B',
        padding: 20,
    },
    tvTopBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        backgroundColor: '#111C3A',
        borderRadius: 16,
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderWidth: 1,
        borderColor: '#1E293B',
    },
    brandGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 14,
    },
    tvBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#0F2942',
        borderWidth: 1,
        borderColor: '#0284C7',
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 6,
    },
    livePulse: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#22C55E',
    },
    tvBadgeText: {
        color: '#E0F2FE',
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    rightControls: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 10,
    },
    clockBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#0F172A',
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: '#334155',
    },
    clockText: {
        color: '#F8FAFC',
        fontSize: 18,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    controlBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: '#1E293B',
        borderWidth: 1,
        borderColor: '#475569',
        ...interactiveCursor,
    },
    controlBtnActive: {
        backgroundColor: '#FACC15',
        borderColor: '#FACC15',
    },
    controlBtnText: {
        color: '#E2E8F0',
        fontSize: 13,
        fontWeight: '700',
    },
    controlBtnTextActive: {
        color: '#0F172A',
    },
    exitBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: '#DC2626',
        ...interactiveCursor,
    },
    exitBtnText: {
        color: '#F8FAFC',
        fontSize: 13,
        fontWeight: '800',
    },
    filterBar: {
        marginTop: 12,
        marginBottom: 14,
    },
    filterChipsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    filterChip: {
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 6,
        backgroundColor: '#1E293B',
        borderWidth: 1,
        borderColor: '#334155',
        ...interactiveCursor,
    },
    filterChipActive: {
        backgroundColor: theme.colors.primary,
        borderColor: '#38BDF8',
    },
    filterChipText: {
        color: '#CBD5E1',
        fontSize: 13,
        fontWeight: '700',
    },
    filterChipTextActive: {
        color: '#FFFFFF',
    },
    tvBody: {
        flex: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 18,
    },
    mainColumn: {
        flex: 1.6,
        minWidth: 320,
        backgroundColor: '#111C3A',
        borderRadius: 18,
        padding: 18,
        borderWidth: 1,
        borderColor: '#1E293B',
    },
    sideColumn: {
        flex: 1,
        minWidth: 280,
        backgroundColor: '#111C3A',
        borderRadius: 18,
        padding: 18,
        borderWidth: 1,
        borderColor: '#1E293B',
    },
    columnHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 14,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#1E293B',
    },
    columnTitleYellow: {
        color: '#FACC15',
        fontSize: 17,
        fontWeight: '900',
        letterSpacing: 0.8,
    },
    columnTitleBlue: {
        color: '#38BDF8',
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    servingList: {
        gap: 14,
    },
    heroTicketCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E293B',
        borderRadius: 16,
        padding: 18,
        borderWidth: 2,
        borderColor: '#38BDF8',
        gap: 18,
    },
    heroTicketCardHighlight: {
        backgroundColor: '#1E3A5F',
        borderColor: '#FACC15',
        borderWidth: 3,
    },
    heroTicketLeft: {
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 135,
    },
    heroTicketEyebrow: {
        color: '#94A3B8',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 1,
    },
    heroTicketCode: {
        color: '#FACC15',
        fontSize: 38,
        fontWeight: '900',
    },
    heroTicketDivider: {
        width: 2,
        height: '80%',
        backgroundColor: '#334155',
    },
    heroTicketRight: {
        flex: 1,
        gap: 6,
    },
    roomPill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 6,
        backgroundColor: '#FACC15',
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 5,
    },
    roomPillText: {
        color: '#0F172A',
        fontSize: 15,
        fontWeight: '900',
    },
    heroPatientName: {
        color: '#F8FAFC',
        fontSize: 24,
        fontWeight: '800',
    },
    heroDoctorText: {
        color: '#CBD5E1',
        fontSize: 15,
        fontWeight: '600',
    },
    emptyServingCard: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 48,
        paddingHorizontal: 24,
        gap: 10,
    },
    emptyServingTitle: {
        color: '#E2E8F0',
        fontSize: 19,
        fontWeight: '800',
        textAlign: 'center',
    },
    emptyServingSubtitle: {
        color: '#94A3B8',
        fontSize: 14,
        textAlign: 'center',
        maxWidth: 420,
    },
    waitingList: {
        gap: 10,
    },
    waitingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E293B',
        borderRadius: 12,
        padding: 12,
        gap: 10,
        borderWidth: 1,
        borderColor: '#334155',
    },
    waitingPosition: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#0F172A',
        alignItems: 'center',
        justifyContent: 'center',
    },
    waitingPositionText: {
        color: '#94A3B8',
        fontSize: 12,
        fontWeight: '800',
    },
    waitingCodeBadge: {
        backgroundColor: '#0284C7',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    waitingCodeText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '900',
    },
    waitingInfo: {
        flex: 1,
        gap: 2,
    },
    waitingPatient: {
        color: '#F8FAFC',
        fontSize: 15,
        fontWeight: '700',
    },
    waitingMeta: {
        color: '#94A3B8',
        fontSize: 12,
        fontWeight: '600',
    },
    emptyWaitingBox: {
        paddingVertical: 32,
        alignItems: 'center',
    },
    emptyWaitingText: {
        color: '#94A3B8',
        fontSize: 14,
        fontWeight: '600',
    },
});