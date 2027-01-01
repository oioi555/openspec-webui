import type { AppLocale } from '$lib/locale';
import { localeStore } from '$lib/state/locale.svelte.ts';

interface DemoTexts {
  label: string;
  hint: string;
  install: string;
  notAvailable: string;
}

/** Kept out of the message catalog, which the installed app ships in full. */
const TEXTS: Record<AppLocale, DemoTexts> = {
  en: {
    label: 'Demo',
    hint: 'Open a sample change and copy its next command for the AI tool you use.',
    install: 'Install',
    notAvailable: 'Not available in the demo. Install OpenSpec WebUI to use it.',
  },
  ja: {
    label: 'デモ',
    hint: 'サンプルの change を開き、次のコマンドをコピーしてみてください。',
    install: 'インストール',
    notAvailable: 'デモでは使えません。OpenSpec WebUI をインストールすると使えます。',
  },
  'pt-BR': {
    label: 'Demo',
    hint: 'Abra uma change de exemplo e copie o próximo comando para a sua ferramenta de IA.',
    install: 'Instalar',
    notAvailable: 'Não disponível na demo. Instale o OpenSpec WebUI para usar.',
  },
  es: {
    label: 'Demo',
    hint: 'Abre un cambio de ejemplo y copia el siguiente comando para tu herramienta de IA.',
    install: 'Instalar',
    notAvailable: 'No disponible en la demo. Instala OpenSpec WebUI para usarlo.',
  },
  'zh-CN': {
    label: '演示',
    hint: '打开一个示例变更，为你使用的 AI 工具复制下一条命令。',
    install: '安装',
    notAvailable: '演示中不可用。安装 OpenSpec WebUI 后即可使用。',
  },
  fr: {
    label: 'Démo',
    hint: "Ouvrez un changement d'exemple et copiez la commande suivante pour votre outil d'IA.",
    install: 'Installer',
    notAvailable: "Indisponible dans la démo. Installez OpenSpec WebUI pour l'utiliser.",
  },
  de: {
    label: 'Demo',
    hint: 'Öffne eine Beispiel-Änderung und kopiere den nächsten Befehl für dein KI-Tool.',
    install: 'Installieren',
    notAvailable: 'In der Demo nicht verfügbar. Installiere OpenSpec WebUI, um es zu nutzen.',
  },
};

/** The texts in the interface language; follows a change of the language. */
export function demoTexts(): DemoTexts {
  return TEXTS[localeStore.value];
}
