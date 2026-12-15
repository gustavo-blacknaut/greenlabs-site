// Helpers de mídia e endereço. O protocolo de sinalização é o mesmo do app de
// desktop, então um participante no navegador conversa normalmente com alguém
// no app de Windows ou Android.

export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  {
    urls: 'turn:openrelay.metered.ca:80',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
  {
    urls: 'turn:openrelay.metered.ca:443',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
];

export type Qualidade = {
  id: string;
  label: string;
  width: number;
  height: number;
  fps: number;
  bitrate: number;
};

export const QUALIDADES: Qualidade[] = [
  { id: '480p24', label: '480p 24fps · mais leve', width: 854, height: 480, fps: 24, bitrate: 750_000 },
  { id: '480p30', label: '480p 30fps · leve', width: 854, height: 480, fps: 30, bitrate: 950_000 },
  { id: '720p30', label: '720p 30fps · padrão', width: 1280, height: 720, fps: 30, bitrate: 2_200_000 },
  { id: '720p60', label: '720p 60fps · fluido', width: 1280, height: 720, fps: 60, bitrate: 3_800_000 },
  { id: '1080p30', label: '1080p 30fps · Full HD', width: 1920, height: 1080, fps: 30, bitrate: 4_500_000 },
  { id: '1080p60', label: '1080p 60fps · Full HD liso', width: 1920, height: 1080, fps: 60, bitrate: 6_500_000 },
];

export const gerarId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

export function pegarQualidade(id: string): Qualidade {
  return QUALIDADES.find((q) => q.id === id) ?? QUALIDADES[2];
}

/**
 * Aceita o endereço com ou sem esquema e devolve ws:// ou wss://.
 *
 * Uma página em HTTPS não consegue abrir ws:// (mixed content), então o padrão
 * para endereços sem esquema acompanha o protocolo da página.
 */
function paginaEstaSegura(paginaSegura?: boolean): boolean {
  return paginaSegura ?? (typeof window !== 'undefined' && window.location.protocol === 'https:');
}

/**
 * Endereços a tentar, em ordem, para o que a pessoa digitou.
 *
 * Com esquema explícito, respeita a escolha e não inventa nada. Sem esquema,
 * a regra vem do protocolo da página:
 *
 * - página http (uso local): tenta `ws://` primeiro e `wss://` depois. A
 *   maioria dos servidores caseiros não tem TLS, e assumir `wss://` fazia
 *   endereços que funcionavam parar de conectar.
 * - página https: só `wss://`. O navegador bloqueia `ws://` a partir de uma
 *   página segura (mixed content), então tentar seria perder tempo.
 */
export function candidatosDeServidor(valor: string, paginaSegura?: boolean): string[] {
  const limpo = String(valor || '').trim().replace(/\/+$/, '');
  if (!limpo) return [];
  if (limpo.startsWith('ws://') || limpo.startsWith('wss://')) return [limpo];
  if (limpo.startsWith('https://')) return [`wss://${limpo.slice(8)}`];
  if (limpo.startsWith('http://')) return [`ws://${limpo.slice(7)}`];
  return paginaEstaSegura(paginaSegura)
    ? [`wss://${limpo}`]
    : [`ws://${limpo}`, `wss://${limpo}`];
}

/** O primeiro candidato: o que a interface mostra como "vai conectar em". */
export function normalizarServidor(valor: string, paginaSegura?: boolean): string {
  return candidatosDeServidor(valor, paginaSegura)[0] ?? '';
}

/**
 * Avisa antes de tentar conectar: o erro que o navegador dá ao bloquear mixed
 * content não explica nada, e a pessoa fica achando que digitou errado.
 */
export function checarMixedContent(enderecoNormalizado: string): string | null {
  if (typeof window === 'undefined') return null;
  if (window.location.protocol !== 'https:') return null;
  if (!enderecoNormalizado.startsWith('ws://')) return null;
  return (
    'Este site está em HTTPS e o navegador bloqueia conexões ws:// a partir daqui. ' +
    'Use um servidor com wss:// (o túnel do aplicativo já entrega isso) ou use o aplicativo.'
  );
}

/**
 * Por que a conexão não abriu, com a hipótese mais provável na frente.
 *
 * "Verifique o endereço do servidor" era a resposta para tudo, e no caso mais
 * comum ela mandava a pessoa para o lugar errado: o endereço estava certo, o
 * que faltava era TLS no servidor.
 *
 * O navegador não conta o motivo de um WebSocket falhar - de propósito, porque
 * a diferença entre "recusou" e "não existe" já seria varredura de porta. O que
 * dá para fazer é olhar o que sabemos: numa página HTTPS o endereço vira
 * `wss://` obrigatoriamente, e a esmagadora maioria dos servidores de
 * sinalização sobe em `ws://` puro. Falhou sem nem abrir, nessa combinação, é
 * quase sempre isso.
 */
export function motivoDaFalha(urlTentada: string): string {
  const paginaSegura = typeof window !== 'undefined' && window.location.protocol === 'https:';

  if (paginaSegura && urlTentada.startsWith('wss://')) {
    return (
      'Não foi possível conectar. Pelo navegador em HTTPS o servidor precisa de conexão segura ' +
      '(wss://). Se o servidor é seu, use o link seguro do aplicativo; ou baixe o app de computador.'
    );
  }

  return 'Não foi possível conectar. Verifique o endereço do servidor e se ele está no ar.';
}

export async function ajustarSender(
  sender: RTCRtpSender | null,
  qualidade: Qualidade
): Promise<void> {
  if (!sender || sender.track?.kind !== 'video') return;
  try {
    const params = sender.getParameters();
    // "balanced", e nao "maintain-resolution".
    //
    // maintain-resolution manda o navegador NUNCA encolher a imagem: quando o
    // encoder nao da conta, ele derruba quadro. Parece a escolha certa para
    // tela (texto fica legivel), e e a escolha errada quando o encoder esta em
    // software - que e o caso de quase todo mundo transmitindo pelo navegador.
    //
    // Medido: 1080p custa 101 ms por quadro para codificar aqui, e 720p custa
    // 40 ms. A 101 ms o teto e ~10 quadros por segundo, e com
    // maintain-resolution o resultado entregue foi 1920x1080 a 6 fps - uma
    // sequencia de fotos. Quem assiste chama isso de travando, e nao ha perda
    // de pacote nenhuma no caminho: a imagem simplesmente nao e produzida.
    //
    // Com balanced o navegador encolhe a resolucao quando precisa e mantem o
    // movimento. Uma tela um pouco menor e fluida se le melhor do que uma tela
    // cheia que anda de dois em dois segundos.
    params.degradationPreference = 'balanced';
    if (!params.encodings?.length) params.encodings = [{}];
    params.encodings[0].maxBitrate = qualidade.bitrate;
    params.encodings[0].maxFramerate = qualidade.fps;
    await sender.setParameters(params);
  } catch {
    // setParameters é best-effort; se o navegador recusar, a chamada continua.
  }
}

export type Participante = {
  id: string;
  name: string;
  pingMs: number;
};

export type ParticipanteFormatado = Participante & { nomeExibido: string };

/** Nomes repetidos ganham sufixo para dar pra diferenciar na lista. */
export function formatarParticipantes(lista: Participante[]): ParticipanteFormatado[] {
  const contagem: Record<string, number> = {};
  return lista.map((item) => {
    const base = (item.name || 'Usuário').trim();
    contagem[base] = (contagem[base] || 0) + 1;
    const n = contagem[base];
    return { ...item, nomeExibido: n === 1 ? base : `${base} (${n})` };
  });
}

export const podeCompartilharTela = (): boolean =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;

export type DisplayMediaOptionsExtended = DisplayMediaStreamOptions & {
  selfBrowserSurface?: 'include' | 'exclude';
  surfaceSwitching?: 'include' | 'exclude';
  systemAudio?: 'include' | 'exclude';
  suppressLocalAudioPlayback?: boolean;
};

export type HTMLMediaElementWithSink = HTMLMediaElement & {
  sinkId?: string;
  setSinkId?: (sinkId: string) => Promise<void>;
};

export function suportaSinkId(): boolean {
  if (typeof window === 'undefined' || typeof HTMLMediaElement === 'undefined') return false;
  return 'setSinkId' in HTMLMediaElement.prototype;
}

/**
 * Modos de áudio ao compartilhar tela **no navegador**.
 *
 * No Chromium, passamos `selfBrowserSurface: 'exclude'`, `surfaceSwitching: 'include'`
 * e `suppressLocalAudioPlayback: true` para impedir que a aba do GreenLabs capture
 * o próprio retorno de áudio da chamada (eliminando eco).
 */
export type ModoAudio = {
  id: 'aba' | 'tudo' | 'mudo';
  label: string;
  badge: string;
  resumo: string;
  constraints: DisplayMediaOptionsExtended;
};

export const MODOS_AUDIO: ModoAudio[] = [
  {
    id: 'aba',
    label: 'Só uma aba',
    badge: 'Recomendado',
    resumo:
      'Captura só o som da aba escolhida (jogo, YouTube, etc.), sem eco do Discord nem do GreenLabs.',
    constraints: {
      audio: {
        suppressLocalAudioPlayback: true,
      } as MediaTrackConstraints,
      video: { displaySurface: 'browser' },
      selfBrowserSurface: 'exclude',
      surfaceSwitching: 'include',
      suppressLocalAudioPlayback: true,
      systemAudio: 'exclude',
    },
  },
  {
    id: 'tudo',
    label: 'Som do PC',
    badge: 'Sistema',
    resumo:
      'Compartilha o som da tela inteira tentando suprimir o retorno da aba do GreenLabs.',
    constraints: {
      audio: {
        suppressLocalAudioPlayback: true,
      } as MediaTrackConstraints,
      selfBrowserSurface: 'exclude',
      surfaceSwitching: 'include',
      suppressLocalAudioPlayback: true,
      systemAudio: 'include',
    },
  },
  {
    id: 'mudo',
    label: 'Sem som',
    badge: 'Só imagem',
    resumo: 'Transmite só o vídeo. Use o microfone separado se quiser falar.',
    constraints: {
      audio: false,
      selfBrowserSurface: 'exclude',
      surfaceSwitching: 'include',
      suppressLocalAudioPlayback: true,
      systemAudio: 'exclude',
    },
  },
];

export function pegarModoAudio(id: string): ModoAudio {
  return MODOS_AUDIO.find((m) => m.id === id) ?? MODOS_AUDIO[0];
}

/** Junta qualidade e modo de áudio nas constraints do getDisplayMedia. */
export function montarConstraintsDeTela(
  qualidade: Qualidade,
  modoAudioId: string
): DisplayMediaStreamOptions {
  const modo = pegarModoAudio(modoAudioId);
  const { video: videoDoModo, ...resto } = modo.constraints;
  const options: DisplayMediaOptionsExtended = {
    ...resto,
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'include',
    suppressLocalAudioPlayback: true,
    systemAudio: modo.id === 'tudo' ? 'include' : 'exclude',
    video: {
      ...(typeof videoDoModo === 'object' ? videoDoModo : {}),
      width: { ideal: qualidade.width, max: qualidade.width },
      height: { ideal: qualidade.height, max: qualidade.height },
      frameRate: { ideal: qualidade.fps, max: qualidade.fps },
    },
  };
  return options as DisplayMediaStreamOptions;
}

/**
 * Numa pagina HTTP nao da para transmitir - so assistir.
 *
 * `navigator.mediaDevices` inteiro so existe em contexto seguro (HTTPS, ou
 * localhost). Numa pagina HTTP servida por um dominio publico ele e
 * `undefined`, entao nao ha captura de tela nem de camera. `RTCPeerConnection`
 * continua funcionando, e por isso assistir funciona normalmente.
 *
 * Isto e o outro lado da moeda do `ws://`: uma pagina HTTPS bloqueia servidor
 * sem TLS, e uma pagina HTTP nao deixa capturar. As duas exigencias se
 * contradizem e nao existe endereco que atenda as duas - quem precisa das duas
 * coisas ou poe TLS no servidor (o aplicativo abre um tunel que faz isso de
 * graca) ou usa o proprio aplicativo, que nao tem essa restricao.
 */
export function soDaParaAssistir(): boolean {
  if (typeof window === 'undefined') return false;
  return !window.isSecureContext;
}
