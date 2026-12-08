import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type AppIconName =
    | 'add-circle'
    | 'calendar'
    | 'check-circle'
    | 'clock'
    | 'close'
    | 'close-circle'
    | 'doctor-plus'
    | 'megaphone'
    | 'pause'
    | 'play'
    | 'search'
    | 'shield-check'
    | 'sparkles'
    | 'stethoscope'
    | 'trash'
    | 'users';

interface AppIconProps {
    name: AppIconName;
    size?: number;
    color?: string;
}

export function AppIcon({
    name,
    size = 18,
    color = '#0F172A',
}: AppIconProps): React.JSX.Element {
    const strokeProps = {
        stroke: color,
        strokeWidth: 2,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
        fill: 'none',
    };

    switch (name) {
        case 'add-circle':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Circle cx="12" cy="12" r="9" {...strokeProps} />
                    <Line x1="12" y1="8" x2="12" y2="16" {...strokeProps} />
                    <Line x1="8" y1="12" x2="16" y2="12" {...strokeProps} />
                </Svg>
            );

        case 'calendar':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Rect x="3" y="4" width="18" height="17" rx="2" {...strokeProps} />
                    <Line x1="16" y1="2" x2="16" y2="6" {...strokeProps} />
                    <Line x1="8" y1="2" x2="8" y2="6" {...strokeProps} />
                    <Line x1="3" y1="10" x2="21" y2="10" {...strokeProps} />
                </Svg>
            );

        case 'check-circle':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Circle cx="12" cy="12" r="9" {...strokeProps} />
                    <Polyline points="9 12 11 14 15 10" {...strokeProps} />
                </Svg>
            );

        case 'clock':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Circle cx="12" cy="12" r="9" {...strokeProps} />
                    <Polyline points="12 7 12 12 15 14" {...strokeProps} />
                </Svg>
            );

        case 'close':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Line x1="18" y1="6" x2="6" y2="18" {...strokeProps} />
                    <Line x1="6" y1="6" x2="18" y2="18" {...strokeProps} />
                </Svg>
            );

        case 'close-circle':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Circle cx="12" cy="12" r="9" {...strokeProps} />
                    <Line x1="15" y1="9" x2="9" y2="15" {...strokeProps} />
                    <Line x1="9" y1="9" x2="15" y2="15" {...strokeProps} />
                </Svg>
            );

        case 'doctor-plus':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Circle cx="9" cy="7" r="4" {...strokeProps} />
                    <Path d="M2 20c0-3.5 3.1-6 7-6s7 2.5 7 6" {...strokeProps} />
                    <Line x1="19" y1="8" x2="19" y2="14" {...strokeProps} />
                    <Line x1="16" y1="11" x2="22" y2="11" {...strokeProps} />
                </Svg>
            );

        case 'megaphone':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z" {...strokeProps} />
                    <Path d="M16 9a4 4 0 0 1 0 6" {...strokeProps} />
                    <Path d="M19 6a8 8 0 0 1 0 12" {...strokeProps} />
                </Svg>
            );

        case 'pause':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Rect x="6" y="5" width="4" height="14" rx="1" {...strokeProps} />
                    <Rect x="14" y="5" width="4" height="14" rx="1" {...strokeProps} />
                </Svg>
            );

        case 'play':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Polyline points="7 5 19 12 7 19 7 5" {...strokeProps} />
                </Svg>
            );

        case 'search':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Circle cx="11" cy="11" r="7" {...strokeProps} />
                    <Line x1="16.5" y1="16.5" x2="21" y2="21" {...strokeProps} />
                </Svg>
            );

        case 'shield-check':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path
                        d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z"
                        {...strokeProps}
                    />
                    <Polyline points="9 12 11 14 15 10" {...strokeProps} />
                </Svg>
            );

        case 'sparkles':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path
                        d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3z"
                        {...strokeProps}
                    />
                    <Line x1="19" y1="16" x2="19" y2="20" {...strokeProps} />
                    <Line x1="17" y1="18" x2="21" y2="18" {...strokeProps} />
                </Svg>
            );

        case 'stethoscope':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path d="M4 4v5a4 4 0 0 0 8 0V4" {...strokeProps} />
                    <Path d="M8 13v3a5 5 0 0 0 10 0v-3" {...strokeProps} />
                    <Circle cx="18" cy="11" r="2" {...strokeProps} />
                </Svg>
            );

        case 'trash':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Polyline points="3 6 5 6 21 6" {...strokeProps} />
                    <Path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" {...strokeProps} />
                    <Path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" {...strokeProps} />
                </Svg>
            );

        case 'users':
        default:
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Circle cx="9" cy="8" r="3.5" {...strokeProps} />
                    <Path d="M2.5 19.5c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" {...strokeProps} />
                    <Circle cx="16.5" cy="9" r="2.5" {...strokeProps} />
                    <Path d="M16.5 14c2.6 0 4.8 1.7 5 4.5" {...strokeProps} />
                </Svg>
            );
    }
}