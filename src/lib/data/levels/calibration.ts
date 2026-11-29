/**
 * Multiplicadores de presión por nivel, obtenidos con la herramienta de calibración
 * (tests/calibrate.test.ts). Garantizan que cada nivel puede superarse con una estrategia
 * razonable sin héroe ni mejoras permanentes. Los niveles que no aparecen usan 1.
 */
export const CALIBRATION: Record<string, number> = {
	'r7-l6': 0.85,
	'r7-l7': 0.85,
	'r7-l9': 0.85,
	'r8-l2': 0.85,
	'r8-l6': 0.522,
	'r8-l8': 0.614,
	'r9-l3': 0.522,
	'r9-l6': 0.85,
	'r10-l4': 0.85,
	'r10-l7': 0.522,
	'r10-l9': 0.85,
	'r10-l10': 0.85
};
