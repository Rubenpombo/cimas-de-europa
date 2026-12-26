import type { CosmeticCategory } from '../types/economy';
import type { FallReport } from '../types/game';
import type { SignatureMechanicId } from '../types/mountain';
import type { LeagueTierId } from '../types/retention';

export type Lang = 'es' | 'en';

export const STRINGS: Record<Lang, Record<string, string>> = {
  es: {
    // Marca y portada
    'app.title': 'CIMAS',
    'app.subtitle': '14 cumbres míticas de España y Europa',
    'app.tagline': 'Escalada de precisión presa a presa',
    'title.play': 'ESCALAR',
    'title.playHint': 'Toca para empezar o arrastra directamente en la pared',
    'title.dailyPill': 'Reto Diario',
    'title.dailyDone': 'Reto Diario completado',
    'title.summitsProgress': '{done}/{total} cumbres',
    'title.streakDays': 'Racha {days} d',
    'title.nextPeak': 'Siguiente cumbre',

    // Navegación principal (dock)
    'nav.peaks': 'Cumbres',
    'nav.daily': 'Diario',
    'nav.league': 'Liga',
    'nav.collection': 'Colección',
    'nav.shop': 'Tienda',
    'nav.settings': 'Ajustes',

    // HUD en vivo
    'hud.altitude': '{m} m',
    'hud.summitTarget': 'Cumbre {m} m',
    'hud.nextGoal': '{label} · {m} m',
    'hud.combo': 'x{combo}',
    'hud.dailyBadge': 'DIARIO',
    'hud.pause': 'Pausar',
    'hud.mute': 'Silenciar audio',
    'hud.unmute': 'Activar audio',
    'hud.sectionEntered': 'Tramo {elevation} m',
    'hud.progressAria': 'Progreso hacia la cumbre: {pct}%',

    // Pausa
    'pause.title': 'Pausa',
    'pause.resume': 'Continuar',
    'pause.retryCheckpoint': 'Desde último anclaje',
    'pause.retryStart': 'Reiniciar vía',
    'pause.soundOn': 'Audio: Activado',
    'pause.soundOff': 'Audio: Silenciado',
    'pause.backMenu': 'Elegir cumbre',

    // Causas de caída
    'fall.title': '¡Caída en pared!',
    'fall.cause.stamina': 'Agotamiento de agarre',
    'fall.cause.loose': 'Presa suelta desprendida',
    'fall.cause.missed_grab': 'Lanzamiento fallido',
    'fall.cause.hazard': 'Golpeado por caída de piedras',
    'fall.cause.ice_slip': 'Resbalón en hielo',
    'fall.altitudeReached': 'Altitud alcanzada',
    'fall.progress': 'Progreso',
    'fall.time': 'Tiempo',
    'fall.perfects': 'Perfectos',
    'fall.retry': 'REINTENTAR',
    'fall.retryInstant': 'Desde la base',
    'fall.checkpoint': 'Desde anclaje',
    'fall.rescueAd': 'Rescate en pared (Anuncio)',
    'fall.rescueAdHint': 'Opcional · Vuelve al último punto seguro',
    'fall.share': 'Compartir caída',
    'fall.menu': 'Cumbres',

    // Cumbre
    'summit.title': '¡CUMBRE!',
    'summit.newRecord': 'NUEVO RÉCORD',
    'summit.dailyComplete': 'RETO DIARIO SUPERADO',
    'summit.elevation': '{m} m',
    'summit.time': 'Tiempo',
    'summit.prevBest': 'Anterior: {time}',
    'summit.falls': 'Caídas',
    'summit.perfects': 'Perfectos',
    'summit.coins': '+{n} monedas',
    'summit.leaguePts': '+{n} pts liga',
    'summit.seasonXp': '+{n} XP temp.',
    'summit.collectibles': '{n} hallazgos',
    'summit.fauna': '{n} fauna',
    'summit.doubleCoinsAd': 'Duplicar monedas (+{n}) · Anuncio',
    'summit.doubleCoinsClaimed': 'Monedas duplicadas',
    'summit.sharePostcard': 'Compartir Postal',
    'summit.copyGhost': 'Copiar código Fantasma',
    'summit.nextPeak': 'Siguiente Cumbre',
    'summit.retry': 'Repetir',
    'summit.allPeaks': 'Ver Cumbres',

    // Anuncio simulado
    'ad.badge': 'ANUNCIO SIMULADO',
    'ad.notice': 'Modo web de prueba: anuncio opcional simulado sin rastreo ni red publicitaria.',
    'ad.remaining': 'Recompensa lista en {sec} s…',
    'ad.completing': 'Entregando recompensa…',
    'ad.placement.checkpoint_rescue': 'Rescate en último punto seguro',
    'ad.placement.post_run_coins': 'Bonificación x2 monedas de cumbre',

    // Compartir y portapapeles
    'share.fallTitle': 'Caída en {mountain} — CIMAS',
    'share.fallText': 'Caí a {altitude} m ({pct}%) en {mountain} ({cause}) jugando a CIMAS.',
    'share.summitTitle': 'Postal de cumbre: {mountain} — CIMAS',
    'share.summitText': '¡Hice cumbre en {mountain} ({altitude} m) en {time} en CIMAS!',
    'share.shared': 'Compartido correctamente',
    'share.downloaded': 'Imagen descargada y texto copiado',
    'share.copied': 'Copiado al portapapeles',
    'share.ghostCopied': 'Código fantasma copiado',
    'share.failed': 'No se pudo compartir en este dispositivo',

    // Pestaña Cumbres
    'peaks.title': '14 Cumbres de España y Europa',
    'peaks.subtitle': 'Progresión alpina de 1 a 5 estrellas',
    'peaks.summited': 'Coronada',
    'peaks.bestTime': 'Mejor: {time}',
    'peaks.notClimbed': 'Sin coronar',
    'peaks.progress': '{pct}% explorado',
    'peaks.collectibles': 'Coleccionables {found}/{total}',
    'peaks.fauna': 'Fauna {found}/{total}',
    'peaks.climb': 'Escalar',
    'peaks.protectedArea': 'Espacio protegido',
    'peaks.mechanic': 'Rasgo alpino',
    'peaks.difficulty': 'Dificultad {n}/5',
    'peaks.estTime': '~{min} min',
    'peaks.infoToggle': 'Ficha',
    'peaks.infoClose': 'Ocultar',

    // Mecánicas características
    'mechanic.volcanic_thermal': 'Térmicas volcánicas',
    'mechanic.sun_glare_melt': 'Deshielo solar',
    'mechanic.glacier_bridge': 'Puente glaciar y cornisas',
    'mechanic.limestone_overhang': 'Desplome calizo',
    'mechanic.conglomerate_bolas': 'Bolos de conglomerado',
    'mechanic.twin_saddle_wind': 'Viento de horcadura',
    'mechanic.granite_fog_clear': 'Niebla de granito',
    'mechanic.altitude_thin_air': 'Aire fino de altura',
    'mechanic.arete_switchback': 'Cambio de arista',
    'mechanic.north_face_rockfall': 'Caída de piedras Norte',
    'mechanic.dolomite_chimney': 'Chimenea dolomítica',
    'mechanic.via_ferrata_iron': 'Clavijas vía ferrata',
    'mechanic.scottish_squall': 'Turbonada atlántica',
    'mechanic.lava_tremor': 'Temblor volcánico',

    // Pestaña Diario
    'daily.title': 'Reto Diario',
    'daily.subtitle': 'Misma vía y semilla para todos hoy · {date}',
    'daily.play': 'Escalar Reto Diario',
    'daily.replay': 'Mejorar tiempo diario',
    'daily.completedBadge': 'Completado · {time}',
    'daily.attempts': '{n} intentos hoy',
    'daily.streakTitle': 'Racha diaria',
    'daily.streakCurrent': '{days} días',
    'daily.streakBest': 'Mejor racha: {days} d',
    'daily.forgivenReady': '1 día perdonado disponible',
    'daily.forgivenUsed': 'Día perdonado usado esta semana',
    'daily.forgivenInfo': 'Si faltas un día, tu escudo semanal protege la racha automáticamente.',
    'daily.missionsTitle': 'Misiones del día',
    'daily.claim': 'Reclamar',
    'daily.claimed': 'Reclamada',
    'daily.leaderboardTitle': 'Clasificación diaria',
    'daily.leaderboardFalls': '{n} caídas',
    'daily.leaderboardEmpty': 'Aún sin marcas registradas hoy.',

    // Pestaña Liga & Temporada
    'league.title': 'Liga Semanal y Temporada',
    'league.subtitle': 'Competición amistosa por puntos de ascensión',
    'league.weekLabel': 'Semana {week}',
    'league.tier.valle': 'Valle',
    'league.tier.collado': 'Collado',
    'league.tier.cresta': 'Cresta',
    'league.tier.glaciar': 'Glaciar',
    'league.tier.cumbre': 'Cumbre',
    'league.promoteZone': 'Zona de ascenso (Top 3)',
    'league.demoteZone': 'Zona de descenso (Últimos 3)',
    'league.points': '{n} pts',
    'league.you': 'Tú',
    'season.title': 'Pase de Temporada',
    'season.xpProgress': '{xp} XP acumulados',
    'season.ends': 'Termina el {date}',
    'season.level': 'Nv. {n}',
    'season.freeTrack': '100% gratuito jugando',
    'season.claim': 'Reclamar',
    'season.claimed': 'Obtenido',
    'season.locked': '{xp} XP',

    // Pestaña Colección
    'collection.title': 'Cuaderno de Montaña',
    'collection.subtitle': 'Postales, banderines, fauna, equipo y fantasmas',
    'collection.tab.postcards': 'Postales',
    'collection.tab.flags': 'Banderines',
    'collection.tab.fauna': 'Fauna',
    'collection.tab.relics': 'Equipo',
    'collection.tab.ghosts': 'Fantasmas',
    'collection.unlocked': '{done}/{total} desbloqueados',
    'collection.lockedPostcard': 'Corona {mountain} para desbloquear esta postal',
    'collection.viewPostcard': 'Ver postal',
    'collection.downloadPostcard': 'Compartir / Guardar PNG',
    'collection.close': 'Cerrar',
    'collection.faunaSpotted': 'Avistada en {mountain}',
    'collection.faunaHidden': 'Aún sin avistar en {mountain}',
    'collection.relicFound': 'Recogido',
    'collection.relicMissing': 'En ruta en {mountain}',
    'collection.ghostTitle': 'Fantasmas de amigos',
    'collection.ghostDesc': 'Pega un código CIMAS1:… compartido por un amigo para competir contra su ascensión.',
    'collection.ghostPlaceholder': 'Pega aquí el código CIMAS1:…',
    'collection.ghostImport': 'Importar',
    'collection.ghostEmpty': 'Todavía no tienes fantasmas guardados. Corona una cumbre o importa un código.',
    'collection.ghostFriend': 'Amigo',
    'collection.ghostPersonal': 'Personal',
    'collection.ghostRace': 'Competir',

    // Pestaña Tienda
    'shop.title': 'Refugio de Equipación',
    'shop.subtitle': 'Personaliza tu estilo alpino',
    'shop.fairBannerTitle': '100% Cosmético — Sin ventaja en juego',
    'shop.fairBannerDesc': 'Ningún artículo altera agarre, energía ni físicas. Todas las cumbres son 100% escalables gratis.',
    'shop.removeAdsTitle': 'Sin Anuncios — Compra única',
    'shop.removeAdsDesc': 'Elimina anuncios opcionales y desbloquea rescates y bonificaciones al instante para siempre.',
    'shop.removeAdsOwned': 'Sin anuncios activo',
    'shop.removeAdsBuy': 'Comprar · {price}',
    'shop.simulatedNotice': 'Tienda simulada en navegador: sin pagos reales ni cargos.',
    'shop.cat.all': 'Todo',
    'shop.cat.outfit': 'Ropa',
    'shop.cat.chalk': 'Magnesio',
    'shop.cat.gear': 'Material',
    'shop.cat.flag': 'Banderines',
    'shop.rarity.classic': 'Clásico',
    'shop.rarity.alpine': 'Alpino',
    'shop.rarity.summit': 'Cumbre',
    'shop.buy': '{coins} monedas',
    'shop.equip': 'Equipar',
    'shop.equipped': 'Equipado',
    'shop.unlockByPlay': 'Desbloqueo jugando',
    'shop.notEnoughCoins': 'Te faltan monedas',
    'shop.previewTitle': 'Probador alpino',
    'shop.previewCurrent': 'Equipación actual',
    'shop.previewActive': 'Probando: {item}',
    'shop.previewHint': 'Toca cualquier artículo para probarlo',
    'shop.previewReset': 'Restablecer',

    // Pestaña Ajustes
    'settings.title': 'Ajustes',
    'settings.subtitle': 'Preferencias locales del dispositivo',
    'settings.profile': 'Nombre de escalador',
    'settings.profilePlaceholder': 'Tu nombre en la cumbre',
    'settings.saveName': 'Guardar',
    'settings.language': 'Idioma',
    'settings.langEs': 'Español (ES)',
    'settings.langEn': 'English',
    'settings.audio': 'Audio y ambiente alpino',
    'settings.audioDesc': 'Efectos de agarre, viento y cumbre',
    'settings.haptics': 'Vibración háptica',
    'settings.hapticsDesc': 'Respuesta táctil en agarres y caídas',
    'settings.notifications': 'Avisos discretos (opcional)',
    'settings.notificationsDesc': 'Solo avisos útiles, nunca spam. Puedes desactivarlos cuando quieras.',
    'settings.notifPerm.granted': 'Permiso concedido',
    'settings.notifPerm.denied': 'Bloqueadas en el navegador',
    'settings.notifPerm.default': 'Sin activar',
    'settings.notifPerm.unsupported': 'No disponible en este navegador',
    'settings.notifDaily': 'Recordatorio de Reto Diario',
    'settings.notifStreak': 'Aviso si tu racha corre peligro',
    'settings.notifLeague': 'Resumen semanal de Liga',
    'settings.statsTitle': 'Tu cuaderno estadístico',
    'settings.statAlt': 'Desnivel total',
    'settings.statSummits': 'Cumbres',
    'settings.statPerfects': 'Agarres perfectos',
    'settings.statJumps': 'Lanzamientos',
    'settings.saveTitle': 'Copia de seguridad local',
    'settings.saveDesc': 'Tu progreso se guarda en este dispositivo sin cuenta obligatoria.',
    'settings.exportSave': 'Exportar partida (JSON)',

    // Genéricos
    'common.close': 'Cerrar',
    'common.on': 'Sí',
    'common.off': 'No',
    'common.coins': '{n} monedas',
  },
  en: {
    // Brand & Title
    'app.title': 'CIMAS',
    'app.subtitle': '14 iconic peaks of Spain & Europe',
    'app.tagline': 'Precision hold-to-hold climbing',
    'title.play': 'CLIMB',
    'title.playHint': 'Tap to start or drag directly on the wall',
    'title.dailyPill': 'Daily Climb',
    'title.dailyDone': 'Daily Climb complete',
    'title.summitsProgress': '{done}/{total} peaks',
    'title.streakDays': '{days}d streak',
    'title.nextPeak': 'Next peak',

    // Main navigation dock
    'nav.peaks': 'Peaks',
    'nav.daily': 'Daily',
    'nav.league': 'League',
    'nav.collection': 'Journal',
    'nav.shop': 'Shop',
    'nav.settings': 'Settings',

    // Live HUD
    'hud.altitude': '{m} m',
    'hud.summitTarget': 'Summit {m} m',
    'hud.nextGoal': '{label} · {m} m',
    'hud.combo': 'x{combo}',
    'hud.dailyBadge': 'DAILY',
    'hud.pause': 'Pause',
    'hud.mute': 'Mute audio',
    'hud.unmute': 'Unmute audio',
    'hud.sectionEntered': 'Section {elevation} m',
    'hud.progressAria': 'Progress toward summit: {pct}%',

    // Pause
    'pause.title': 'Paused',
    'pause.resume': 'Resume',
    'pause.retryCheckpoint': 'From last anchor',
    'pause.retryStart': 'Restart route',
    'pause.soundOn': 'Audio: On',
    'pause.soundOff': 'Audio: Muted',
    'pause.backMenu': 'Choose peak',

    // Fall causes
    'fall.title': 'Wall Fall!',
    'fall.cause.stamina': 'Grip exhausted',
    'fall.cause.loose': 'Loose hold broke away',
    'fall.cause.missed_grab': 'Missed dyno grab',
    'fall.cause.hazard': 'Knocked off by falling rock',
    'fall.cause.ice_slip': 'Slipped on ice',
    'fall.altitudeReached': 'Altitude reached',
    'fall.progress': 'Progress',
    'fall.time': 'Time',
    'fall.perfects': 'Perfects',
    'fall.retry': 'RETRY',
    'fall.retryInstant': 'From base',
    'fall.checkpoint': 'From anchor',
    'fall.rescueAd': 'Wall Rescue (Ad)',
    'fall.rescueAdHint': 'Optional · Return to last safe hold',
    'fall.share': 'Share fall',
    'fall.menu': 'Peaks',

    // Summit
    'summit.title': 'SUMMIT!',
    'summit.newRecord': 'NEW RECORD',
    'summit.dailyComplete': 'DAILY CLIMB COMPLETE',
    'summit.elevation': '{m} m',
    'summit.time': 'Time',
    'summit.prevBest': 'Previous: {time}',
    'summit.falls': 'Falls',
    'summit.perfects': 'Perfects',
    'summit.coins': '+{n} coins',
    'summit.leaguePts': '+{n} league pts',
    'summit.seasonXp': '+{n} season XP',
    'summit.collectibles': '{n} finds',
    'summit.fauna': '{n} wildlife',
    'summit.doubleCoinsAd': 'Double coins (+{n}) · Ad',
    'summit.doubleCoinsClaimed': 'Coins doubled',
    'summit.sharePostcard': 'Share Postcard',
    'summit.copyGhost': 'Copy Ghost Code',
    'summit.nextPeak': 'Next Summit',
    'summit.retry': 'Climb Again',
    'summit.allPeaks': 'All Peaks',

    // Simulated Ad
    'ad.badge': 'SIMULATED AD',
    'ad.notice': 'Web preview mode: simulated optional rewarded ad with no ad network or tracking.',
    'ad.remaining': 'Reward ready in {sec}s…',
    'ad.completing': 'Granting reward…',
    'ad.placement.checkpoint_rescue': 'Safe wall anchor rescue',
    'ad.placement.post_run_coins': '2x summit coin bonus',

    // Share & clipboard
    'share.fallTitle': 'Fall on {mountain} — CIMAS',
    'share.fallText': 'Fell at {altitude} m ({pct}%) on {mountain} ({cause}) playing CIMAS.',
    'share.summitTitle': 'Summit Postcard: {mountain} — CIMAS',
    'share.summitText': 'Summited {mountain} ({altitude} m) in {time} on CIMAS!',
    'share.shared': 'Shared successfully',
    'share.downloaded': 'Image downloaded & text copied',
    'share.copied': 'Copied to clipboard',
    'share.ghostCopied': 'Ghost code copied',
    'share.failed': 'Unable to share on this device',

    // Peaks tab
    'peaks.title': '14 Peaks of Spain & Europe',
    'peaks.subtitle': 'Alpine progression from 1 to 5 stars',
    'peaks.summited': 'Summited',
    'peaks.bestTime': 'Best: {time}',
    'peaks.notClimbed': 'Unclimbed',
    'peaks.progress': '{pct}% explored',
    'peaks.collectibles': 'Collectibles {found}/{total}',
    'peaks.fauna': 'Wildlife {found}/{total}',
    'peaks.climb': 'Climb',
    'peaks.protectedArea': 'Protected area',
    'peaks.mechanic': 'Alpine feature',
    'peaks.difficulty': 'Difficulty {n}/5',
    'peaks.estTime': '~{min} min',
    'peaks.infoToggle': 'Info',
    'peaks.infoClose': 'Hide',

    // Signature mechanics
    'mechanic.volcanic_thermal': 'Volcanic thermals',
    'mechanic.sun_glare_melt': 'Solar melt cycle',
    'mechanic.glacier_bridge': 'Glacier bridge & cornice',
    'mechanic.limestone_overhang': 'Limestone overhang',
    'mechanic.conglomerate_bolas': 'Conglomerate domes',
    'mechanic.twin_saddle_wind': 'Saddle crosswinds',
    'mechanic.granite_fog_clear': 'Granite mist',
    'mechanic.altitude_thin_air': 'High-altitude thin air',
    'mechanic.arete_switchback': 'Ridge switchback',
    'mechanic.north_face_rockfall': 'North face rockfall',
    'mechanic.dolomite_chimney': 'Dolomite chimney',
    'mechanic.via_ferrata_iron': 'Via ferrata pegs',
    'mechanic.scottish_squall': 'Atlantic squalls',
    'mechanic.lava_tremor': 'Seismic tremors',

    // Daily tab
    'daily.title': 'Daily Climb',
    'daily.subtitle': 'Same seeded route for everyone today · {date}',
    'daily.play': 'Climb Daily Route',
    'daily.replay': 'Beat daily time',
    'daily.completedBadge': 'Completed · {time}',
    'daily.attempts': '{n} attempts today',
    'daily.streakTitle': 'Daily Streak',
    'daily.streakCurrent': '{days} days',
    'daily.streakBest': 'Best streak: {days}d',
    'daily.forgivenReady': '1 forgiven day ready',
    'daily.forgivenUsed': 'Forgiven day used this week',
    'daily.forgivenInfo': 'Miss a day and your weekly grace shield automatically protects your streak.',
    'daily.missionsTitle': 'Daily Missions',
    'daily.claim': 'Claim',
    'daily.claimed': 'Claimed',
    'daily.leaderboardTitle': 'Daily Leaderboard',
    'daily.leaderboardFalls': '{n} falls',
    'daily.leaderboardEmpty': 'No runs recorded yet today.',

    // League & Season tab
    'league.title': 'Weekly League & Season',
    'league.subtitle': 'Friendly climbing points standings',
    'league.weekLabel': 'Week {week}',
    'league.tier.valle': 'Valley',
    'league.tier.collado': 'Col',
    'league.tier.cresta': 'Ridge',
    'league.tier.glaciar': 'Glacier',
    'league.tier.cumbre': 'Summit',
    'league.promoteZone': 'Promotion zone (Top 3)',
    'league.demoteZone': 'Demotion zone (Bottom 3)',
    'league.points': '{n} pts',
    'league.you': 'You',
    'season.title': 'Season Pass',
    'season.xpProgress': '{xp} XP earned',
    'season.ends': 'Ends {date}',
    'season.level': 'Lv. {n}',
    'season.freeTrack': '100% free through play',
    'season.claim': 'Claim',
    'season.claimed': 'Claimed',
    'season.locked': '{xp} XP',

    // Collection tab
    'collection.title': 'Alpine Journal',
    'collection.subtitle': 'Postcards, flags, wildlife, gear & friend ghosts',
    'collection.tab.postcards': 'Postcards',
    'collection.tab.flags': 'Flags',
    'collection.tab.fauna': 'Wildlife',
    'collection.tab.relics': 'Gear',
    'collection.tab.ghosts': 'Ghosts',
    'collection.unlocked': '{done}/{total} unlocked',
    'collection.lockedPostcard': 'Summit {mountain} to unlock this postcard',
    'collection.viewPostcard': 'View postcard',
    'collection.downloadPostcard': 'Share / Save PNG',
    'collection.close': 'Close',
    'collection.faunaSpotted': 'Spotted on {mountain}',
    'collection.faunaHidden': 'Not yet spotted on {mountain}',
    'collection.relicFound': 'Collected',
    'collection.relicMissing': 'Hidden on {mountain}',
    'collection.ghostTitle': 'Friend Ghosts',
    'collection.ghostDesc': 'Paste a CIMAS1:… code shared by a friend to race against their climb.',
    'collection.ghostPlaceholder': 'Paste CIMAS1:… code here',
    'collection.ghostImport': 'Import',
    'collection.ghostEmpty': 'No ghosts saved yet. Summit a peak or import a friend code.',
    'collection.ghostFriend': 'Friend',
    'collection.ghostPersonal': 'Personal',
    'collection.ghostRace': 'Race',

    // Shop tab
    'shop.title': 'Basecamp Outfitters',
    'shop.subtitle': 'Customize your alpine style',
    'shop.fairBannerTitle': '100% Cosmetic — Zero Gameplay Advantage',
    'shop.fairBannerDesc': 'No item affects grip, stamina, or physics. Every summit is 100% climbable for free.',
    'shop.removeAdsTitle': 'Ad-Free — One-Time Purchase',
    'shop.removeAdsDesc': 'Removes optional ads and unlocks rescues and summit bonuses instantly forever.',
    'shop.removeAdsOwned': 'Ad-Free active',
    'shop.removeAdsBuy': 'Buy · {price}',
    'shop.simulatedNotice': 'Simulated web store: no real payments or charges.',
    'shop.cat.all': 'All',
    'shop.cat.outfit': 'Outfits',
    'shop.cat.chalk': 'Chalk',
    'shop.cat.gear': 'Gear',
    'shop.cat.flag': 'Flags',
    'shop.rarity.classic': 'Classic',
    'shop.rarity.alpine': 'Alpine',
    'shop.rarity.summit': 'Summit',
    'shop.buy': '{coins} coins',
    'shop.equip': 'Equip',
    'shop.equipped': 'Equipped',
    'shop.unlockByPlay': 'Unlock via play',
    'shop.notEnoughCoins': 'Not enough coins',
    'shop.previewTitle': 'Alpine Fitting Room',
    'shop.previewCurrent': 'Current loadout',
    'shop.previewActive': 'Previewing: {item}',
    'shop.previewHint': 'Tap any item to preview it live',
    'shop.previewReset': 'Reset',

    // Settings tab
    'settings.title': 'Settings',
    'settings.subtitle': 'Local device preferences',
    'settings.profile': 'Climber name',
    'settings.profilePlaceholder': 'Your summit name',
    'settings.saveName': 'Save',
    'settings.language': 'Language',
    'settings.langEs': 'Español (ES)',
    'settings.langEn': 'English',
    'settings.audio': 'Audio & alpine ambience',
    'settings.audioDesc': 'Hold grabs, wind & summit cues',
    'settings.haptics': 'Haptic feedback',
    'settings.hapticsDesc': 'Tactile pulse on grabs and falls',
    'settings.notifications': 'Sparse notifications (opt-in)',
    'settings.notificationsDesc': 'Only helpful alerts, never spam. Disable anytime.',
    'settings.notifPerm.granted': 'Permission granted',
    'settings.notifPerm.denied': 'Blocked in browser',
    'settings.notifPerm.default': 'Not enabled',
    'settings.notifPerm.unsupported': 'Unavailable in this browser',
    'settings.notifDaily': 'Daily Climb reminder',
    'settings.notifStreak': 'Streak at-risk protection alert',
    'settings.notifLeague': 'Weekly League summary',
    'settings.statsTitle': 'Climbing Stats',
    'settings.statAlt': 'Total elevation',
    'settings.statSummits': 'Summits',
    'settings.statPerfects': 'Perfect grabs',
    'settings.statJumps': 'Jumps',
    'settings.saveTitle': 'Local Save Backup',
    'settings.saveDesc': 'Your progress is stored locally on this device with no account required.',
    'settings.exportSave': 'Export Save (JSON)',

    // Generic
    'common.close': 'Close',
    'common.on': 'On',
    'common.off': 'Off',
    'common.coins': '{n} coins',
  },
};

export function t(
  lang: Lang,
  key: string,
  vars?: Record<string, string | number>
): string {
  const dict = STRINGS[lang] ?? STRINGS.es;
  let value = dict[key] ?? STRINGS.es[key] ?? key;
  if (vars) {
    for (const [varKey, varVal] of Object.entries(vars)) {
      value = value.replaceAll(`{${varKey}}`, String(varVal));
    }
  }
  return value;
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  const secStr = secs < 10 ? `0${secs}` : `${secs}`;
  return `${mins}:${secStr}.${tenths}`;
}

export function formatMeters(meters: number, lang: Lang): string {
  const rounded = Math.max(0, Math.round(meters));
  return `${rounded.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US')} m`;
}

export function getFallCauseLabel(cause: FallReport['cause'], lang: Lang): string {
  return t(lang, `fall.cause.${cause}`);
}

export function getLeagueTierLabel(tier: LeagueTierId, lang: Lang): string {
  return t(lang, `league.tier.${tier}`);
}

export function getSignatureMechanicLabel(
  mechanic: SignatureMechanicId,
  lang: Lang
): string {
  return t(lang, `mechanic.${mechanic}`);
}

export function getCosmeticCategoryLabel(
  category: CosmeticCategory,
  lang: Lang
): string {
  return t(lang, `shop.cat.${category}`);
}
