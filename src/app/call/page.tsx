'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import EntrarSala from '@/components/call/EntrarSala';
import SalaAoVivo from '@/components/call/SalaAoVivo';
import { ErroSenhaNecessaria, useCall } from '@/lib/useCall';
import { criarCanalDeGanho, type CanalDeGanho } from '@/lib/audioMixer';
import {
  montarConstraintsDeTela,
  pegarQualidade,
  podeCompartilharTela,
} from '@/lib/webrtc';
import { lembrarServidor, salvarPreferencias } from '@/lib/storage';

const semInscricao = () => () => {};
const noCliente = () => podeCompartilharTela();
const noServidor = () => false;

type RegistroCanal = {
  canal: CanalDeGanho;
  tipo: 'mic' | 'screen';
};

export default function CallPage() {
  const call = useCall();
  const [nome, setNome] = useState('');
  const [servidor, setServidor] = useState('');
  const [sala, setSala] = useState('call1');
  const [qualidade, setQualidade] = useState('720p30');
  const [modoAudio, setModoAudio] = useState('aba');
  const [cameraId, setCameraId] = useState('');
  const [micId, setMicId] = useState('');
  const [micMudo, setMicMudo] = useState(false);
  const [micGain, setMicGain] = useState(1);
  const [telaAudioMudo, setTelaAudioMudo] = useState(false);
  const [telaAudioGain, setTelaAudioGain] = useState(1);
  const [aviso, setAviso] = useState('');
  const temTela = useSyncExternalStore(semInscricao, noCliente, noServidor);

  const canaisGanhoRef = useRef(new Map<string, RegistroCanal>());

  // Limpa canais de ganho cujos streams foram removidos ou encerrados pelo navegador.
  useEffect(() => {
    const idsAtivos = new Set(call.streams.map((s) => s.id));
    for (const [id, reg] of canaisGanhoRef.current.entries()) {
      if (!idsAtivos.has(id)) {
        reg.canal.dispose();
        canaisGanhoRef.current.delete(id);
      }
    }
  }, [call.streams]);

  useEffect(() => {
    const mapa = canaisGanhoRef.current;
    return () => {
      for (const reg of mapa.values()) {
        reg.canal.dispose();
      }
      mapa.clear();
    };
  }, []);

  // Streams locais com microfone (câmera ou somente mic).
  const streamsComMic = useMemo(
    () =>
      call.streams.filter(
        (s) =>
          s.local &&
          (s.kind === 'mic' || s.kind === 'camera') &&
          s.stream.getAudioTracks().length > 0
      ),
    [call.streams]
  );

  // Streams locais de tela com áudio (aba ou sistema).
  const streamsTelaComAudio = useMemo(
    () =>
      call.streams.filter(
        (s) => s.local && s.kind === 'screen' && s.stream.getAudioTracks().length > 0
      ),
    [call.streams]
  );

  const micAtivo = streamsComMic.length > 0;
  const telaComAudioAtiva = streamsTelaComAudio.length > 0;
  const micStreamApenas = useMemo(
    () => call.streams.find((s) => s.local && s.kind === 'mic') ?? null,
    [call.streams]
  );
  const micStreamPrincipal = streamsComMic[0]?.stream ?? null;
  const telaAudioStreamPrincipal = streamsTelaComAudio[0]?.stream ?? null;

  const entrar = async (dados: {
    nome: string;
    servidor: string;
    sala: string;
    senha?: string;
  }) => {
    setNome(dados.nome);
    setServidor(dados.servidor);
    setSala(dados.sala);
    salvarPreferencias({ nome: dados.nome, servidor: dados.servidor, sala: dados.sala });
    try {
      await call.conectar(dados);
      lembrarServidor(dados.servidor);
    } catch (err) {
      if (err instanceof ErroSenhaNecessaria) return;
      call.setErro(err instanceof Error ? err.message : 'Não foi possível conectar.');
    }
  };

  const compartilharTela = async (
    qualidadeEscolhida?: string,
    modoAudioEscolhido?: string
  ) => {
    const qId = qualidadeEscolhida ?? qualidade;
    const mId = modoAudioEscolhido ?? modoAudio;
    if (qualidadeEscolhida) setQualidade(qualidadeEscolhida);
    if (modoAudioEscolhido) setModoAudio(modoAudioEscolhido);

    const q = pegarQualidade(qId);
    try {
      const rawStream = await navigator.mediaDevices.getDisplayMedia(
        montarConstraintsDeTela(q, mId)
      );
      const temAudio = rawStream.getAudioTracks().length > 0;
      const canal = temAudio
        ? criarCanalDeGanho(rawStream, telaAudioGain, telaAudioMudo)
        : null;
      const publicado = await call.publicarStream(
        'screen',
        `Tela - ${nome || 'você'}`,
        canal ? canal.stream : rawStream,
        q
      );
      if (canal) {
        canaisGanhoRef.current.set(publicado.id, { canal, tipo: 'screen' });
      }
      setAviso('');
    } catch (err) {
      if ((err as DOMException)?.name !== 'NotAllowedError') {
        setAviso('Não foi possível transmitir a tela.');
      }
    }
  };

  const ligarCamera = async () => {
    try {
      const videoConstraint: MediaTrackConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        ...(cameraId ? { deviceId: { exact: cameraId } } : {}),
      };
      // Se já existe um stream dedicado de microfone, não duplica a captura de áudio.
      const audioConstraint: boolean | MediaTrackConstraints = micStreamApenas
        ? false
        : micId
          ? { deviceId: { exact: micId } }
          : true;

      const rawStream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraint,
        audio: audioConstraint,
      });

      const temAudio = rawStream.getAudioTracks().length > 0;
      const canal = temAudio ? criarCanalDeGanho(rawStream, micGain, micMudo) : null;

      const publicado = await call.publicarStream(
        'camera',
        `Câmera - ${nome || 'você'}`,
        canal ? canal.stream : rawStream,
        pegarQualidade('720p30')
      );
      if (canal) {
        canaisGanhoRef.current.set(publicado.id, { canal, tipo: 'mic' });
      }
      setAviso('');
    } catch (err) {
      if ((err as DOMException)?.name !== 'NotAllowedError') {
        setAviso('Não foi possível acessar a câmera ou o microfone.');
      }
    }
  };

  const alternarMicrofone = useCallback(async () => {
    if (streamsComMic.length > 0) {
      const proximoMudo = !micMudo;
      for (const item of streamsComMic) {
        const reg = canaisGanhoRef.current.get(item.id);
        if (reg) {
          reg.canal.setMuted(proximoMudo);
        } else {
          for (const track of item.stream.getAudioTracks()) {
            track.enabled = !proximoMudo;
          }
        }
      }
      setMicMudo(proximoMudo);
      return;
    }

    try {
      const rawStream = await navigator.mediaDevices.getUserMedia({
        audio: micId ? { deviceId: { exact: micId } } : true,
        video: false,
      });
      setMicMudo(false);
      const canal = criarCanalDeGanho(rawStream, micGain, false);
      const publicado = await call.publicarStream('mic', `Mic - ${nome || 'você'}`, canal.stream);
      canaisGanhoRef.current.set(publicado.id, { canal, tipo: 'mic' });
      setAviso('');
    } catch (err) {
      if ((err as DOMException)?.name !== 'NotAllowedError') {
        setAviso('Não foi possível acessar o microfone.');
      }
    }
  }, [call, micGain, micId, micMudo, nome, streamsComMic]);

  const alterarMicGain = useCallback(
    (valor: number) => {
      const clamped = Math.max(0, Math.min(1, valor));
      setMicGain(clamped);
      const deveMutar = clamped === 0;
      setMicMudo(deveMutar);
      for (const item of streamsComMic) {
        const reg = canaisGanhoRef.current.get(item.id);
        if (reg) {
          reg.canal.setGain(clamped);
          reg.canal.setMuted(deveMutar);
        } else {
          for (const t of item.stream.getAudioTracks()) t.enabled = !deveMutar;
        }
      }
    },
    [streamsComMic]
  );

  const alternarAudioTela = useCallback(() => {
    const proximoMudo = !telaAudioMudo;
    setTelaAudioMudo(proximoMudo);
    for (const item of streamsTelaComAudio) {
      const reg = canaisGanhoRef.current.get(item.id);
      if (reg) {
        reg.canal.setMuted(proximoMudo);
      } else {
        for (const t of item.stream.getAudioTracks()) t.enabled = !proximoMudo;
      }
    }
  }, [streamsTelaComAudio, telaAudioMudo]);

  const alterarTelaAudioGain = useCallback(
    (valor: number) => {
      const clamped = Math.max(0, Math.min(1, valor));
      setTelaAudioGain(clamped);
      const deveMutar = clamped === 0;
      setTelaAudioMudo(deveMutar);
      for (const item of streamsTelaComAudio) {
        const reg = canaisGanhoRef.current.get(item.id);
        if (reg) {
          reg.canal.setGain(clamped);
          reg.canal.setMuted(deveMutar);
        } else {
          for (const t of item.stream.getAudioTracks()) t.enabled = !deveMutar;
        }
      }
    },
    [streamsTelaComAudio]
  );

  const desligarMicSomente = useCallback(() => {
    if (micStreamApenas) {
      void call.removerStreamLocal(micStreamApenas.id);
      setMicMudo(false);
    }
  }, [call, micStreamApenas]);

  const encerrarStream = useCallback(
    (id: string) => {
      const reg = canaisGanhoRef.current.get(id);
      if (reg) {
        reg.canal.dispose();
        canaisGanhoRef.current.delete(id);
      }
      void call.removerStreamLocal(id);
    },
    [call]
  );

  const sairDaSala = useCallback(() => {
    for (const reg of canaisGanhoRef.current.values()) {
      reg.canal.dispose();
    }
    canaisGanhoRef.current.clear();
    call.desconectar();
  }, [call]);

  if (!call.conectado) {
    return (
      <EntrarSala
        conectando={call.conectando}
        erro={call.erro}
        precisaDeSenha={call.precisaDeSenha}
        temTela={temTela}
        onFecharPedidoSenha={call.limparPedidoSenha}
        onEntrar={entrar}
      />
    );
  }

  return (
    <SalaAoVivo
      nome={nome}
      servidor={servidor}
      sala={sala}
      modoSfu={call.modoSfu}
      pingMs={call.pingMs}
      reconectando={call.reconectando}
      streams={call.streams}
      participantes={call.participantes}
      temTela={temTela}
      modoAudio={modoAudio}
      qualidade={qualidade}
      cameraId={cameraId}
      micId={micId}
      micAtivo={micAtivo}
      micMudo={micMudo}
      micGain={micGain}
      micStream={micStreamPrincipal}
      telaComAudioAtiva={telaComAudioAtiva}
      telaAudioMudo={telaAudioMudo}
      telaAudioGain={telaAudioGain}
      telaAudioStream={telaAudioStreamPrincipal}
      temMicSomente={!!micStreamApenas}
      aviso={aviso}
      onModoAudioChange={setModoAudio}
      onQualidadeChange={setQualidade}
      onCameraIdChange={setCameraId}
      onMicIdChange={setMicId}
      onCompartilharTela={compartilharTela}
      onLigarCamera={ligarCamera}
      onAlternarMicrofone={alternarMicrofone}
      onMicGainChange={alterarMicGain}
      onAlternarAudioTela={alternarAudioTela}
      onTelaAudioGainChange={alterarTelaAudioGain}
      onDesligarMicSomente={desligarMicSomente}
      onEncerrarStream={encerrarStream}
      onSair={sairDaSala}
      onFecharAviso={() => setAviso('')}
    />
  );
}
