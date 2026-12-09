import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type AppIconName =
    | 'google'
    | 'add-circle'
    | 'calendar'
    | 'check-circle'
    | 'clipboard'
    | 'clock'
    | 'close'
    | 'close-circle'
    | 'doctor-plus'
    | 'download'
    | 'eye'
    | 'eye-off'
    | 'home'
    | 'lock'
    | 'log-out'
    | 'mail'
    | 'map-pin'
    | 'megaphone'
    | 'pause'
    | 'play'
    | 'printer'
    | 'search'
    | 'shield-check'
    | 'sparkles'
    | 'stethoscope'
    | 'ticket'
    | 'trash'
    | 'tv'
    | 'user'
    | 'users'
    | 'volume';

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
        case 'google':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <Path
                        fill="#34A853"
                        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.2 7.24 24 12 24Z"
                    />
                    <Path
                        fill="#FBBC05"
                        d="M5.02 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.01C.37 7.45 0 8.89 0 10.42s.37 2.97 1.01 4.25l4.01-3.14Z"
                    />
                    <Path
                        fill="#EA4335"
                        d="M12 4.75c1.79 0 3.4.62 4.67 1.82l3.5-3.5C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.01 6.83l4.01 3.14c.98-2.95 3.73-5.22 6.98-5.22Z"
                    />
                </Svg>
            );
        case 'add-circle':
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

        case 'clipboard':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path d="M9 4h6a1 1 0 0 1 1 1v2H8V5a1 1 0 0 1 1-1z" {...strokeProps} />
                    <Path
                        d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"
                        {...strokeProps}
                    />
                    <Line x1="8" y1="12" x2="16" y2="12" {...strokeProps} />
                    <Line x1="8" y1="16" x2="13" y2="16" {...strokeProps} />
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

        case 'download':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" {...strokeProps} />
                    <Polyline points="7 10 12 15 17 10" {...strokeProps} />
                    <Line x1="12" y1="15" x2="12" y2="3" {...strokeProps} />
                </Svg>
            );

        case 'eye':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" {...strokeProps} />
                    <Circle cx="12" cy="12" r="3" {...strokeProps} />
                </Svg>
            );

        case 'eye-off':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path
                        d="M17.9 17.9A10.7 10.7 0 0 1 12 19.5c-6.5 0-10-7.5-10-7.5a18.5 18.5 0 0 1 5.1-5.6"
                        {...strokeProps}
                    />
                    <Path
                        d="M9.9 4.7A10.4 10.4 0 0 1 12 4.5c6.5 0 10 7.5 10 7.5a18.5 18.5 0 0 1-2.6 3.7"
                        {...strokeProps}
                    />
                    <Line x1="3" y1="3" x2="21" y2="21" {...strokeProps} />
                </Svg>
            );

        case 'home':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Polyline points="3 10.5 12 3 21 10.5" {...strokeProps} />
                    <Path d="M5 9.5V20h14V9.5" {...strokeProps} />
                </Svg>
            );

        case 'lock':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Rect x="4" y="11" width="16" height="10" rx="2" {...strokeProps} />
                    <Path d="M8 11V7a4 4 0 0 1 8 0v4" {...strokeProps} />
                </Svg>
            );

        case 'log-out':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" {...strokeProps} />
                    <Polyline points="16 17 21 12 16 7" {...strokeProps} />
                    <Line x1="21" y1="12" x2="9" y2="12" {...strokeProps} />
                </Svg>
            );

        case 'mail':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Rect x="3" y="5" width="18" height="14" rx="2" {...strokeProps} />
                    <Polyline points="3 7 12 13 21 7" {...strokeProps} />
                </Svg>
            );

        case 'map-pin':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z" {...strokeProps} />
                    <Circle cx="12" cy="11" r="2.2" {...strokeProps} />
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

        case 'printer':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Polyline points="6 9 6 2 18 2 18 9" {...strokeProps} />
                    <Path
                        d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"
                        {...strokeProps}
                    />
                    <Rect x="6" y="14" width="12" height="8" rx="1" {...strokeProps} />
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

        case 'ticket':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path
                        d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V9z"
                        {...strokeProps}
                    />
                    <Line x1="10" y1="8" x2="10" y2="16" {...strokeProps} />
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

        case 'tv':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Rect x="2" y="4" width="20" height="13" rx="2" {...strokeProps} />
                    <Line x1="8" y1="21" x2="16" y2="21" {...strokeProps} />
                    <Line x1="12" y1="17" x2="12" y2="21" {...strokeProps} />
                </Svg>
            );

        case 'user':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Circle cx="12" cy="8" r="4" {...strokeProps} />
                    <Path d="M4 20c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5" {...strokeProps} />
                </Svg>
            );

        case 'volume':
            return (
                <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path d="M11 5L6 9H3v6h3l5 4V5z" {...strokeProps} />
                    <Path d="M15.5 8.5a5 5 0 0 1 0 7" {...strokeProps} />
                    <Path d="M18.5 5.5a9 9 0 0 1 0 13" {...strokeProps} />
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