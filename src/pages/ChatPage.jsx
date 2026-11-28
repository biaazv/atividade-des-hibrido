import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/useAuth';
import {
  subscribeToMessages,
  sendMessage,
  deleteMessage,
  subscribeToConnectionState,
} from '../services/chatService';
import { subscribeToUserHabits } from '../services/habitsService';
import {
  MessageSquare,
  Send,
  Trash2,
  Sparkles,
  Radio,
  Tag,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function ChatPage({ selectedHabitForChat, onClearSelectedHabit }) {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [userHabits, setUserHabits] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [isConnected, setIsConnected] = useState(false);

  // Form states
  const [inputText, setInputText] = useState('');
  const [activeHabit, setActiveHabit] = useState(selectedHabitForChat || null);

  const messagesEndRef = useRef(null);

  // Monitora o status de conexão com o Realtime Database (.info/connected)
  useEffect(() => {
    const unsubscribe = subscribeToConnectionState((connected) => {
      setIsConnected(connected);
      if (connected) {
        setError('');
      }
    });
    return () => unsubscribe();
  }, []);

  // Carrega os hábitos do usuário para que ele possa escolher vincular ao comentário
  useEffect(() => {
    if (!currentUser?.uid) return;

    const unsubscribe = subscribeToUserHabits(
      currentUser.uid,
      (habits) => {
        setUserHabits(habits);
      },
      (err) => console.error('Erro ao carregar hábitos no chat:', err)
    );

    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Escuta mensagens em tempo real no Realtime Database
  useEffect(() => {
    const unsubscribe = subscribeToMessages(
      (items) => {
        setMessages(items);
        setLoadingMessages(false);
        setError('');
      },
      (err) => {
        setError(
          err?.message ||
            'Não foi possível conectar ao Realtime Database. Verifique se o banco foi ativado no Firebase Console.'
        );
        setLoadingMessages(false);
      }
    );

    return () => unsubscribe();
  }, []);


  // Rola automaticamente para a última mensagem
  useEffect(() => {
    if (!loadingMessages) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loadingMessages]);

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!inputText.trim() || sending) return;

    try {
      setSending(true);
      setError('');
      await sendMessage(currentUser, {
        text: inputText,
        habitTitle: activeHabit?.title || null,
        habitCategory: activeHabit?.category || null,
      });

      setInputText('');
      // Limpa hábito ativo após envio se era pré-selecionado
      if (onClearSelectedHabit) {
        onClearSelectedHabit();
      }
      setActiveHabit(null);
    } catch (err) {
      console.error('Erro ao enviar mensagem:', err);
      setError('Erro ao enviar mensagem. Verifique sua conexão e regras do Firebase.');
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteMessage(messageId) {
    if (!window.confirm('Tem certeza que deseja apagar esta mensagem?')) return;
    try {
      await deleteMessage(messageId);
    } catch (err) {
      console.error('Erro ao excluir mensagem:', err);
      alert('Não foi possível excluir a mensagem.');
    }
  }

  function formatTime(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function formatDate(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString([], { day: '2-digit', month: '2-digit' });
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col h-[calc(100vh-4rem)]">
      {/* Cabeçalho do Chat */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-indigo-600" />
              <span>Chat da Comunidade de Hábitos</span>
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Compartilhe vitórias, desafios e troque experiências sobre suas rotinas.
          </p>
        </div>

        {/* Status Realtime Database */}
        {isConnected ? (
          <div className="flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Radio className="w-3.5 h-3.5" />
            <span>Realtime Conectado</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            <Radio className="w-3.5 h-3.5" />
            <span>Aguardando Conexão</span>
          </div>
        )}
      </div>

      {/* Alerta de Erro e Guia de Configuração */}
      {error && (
        <div className="mb-4 p-4 bg-amber-50/90 border border-amber-200 rounded-2xl text-amber-900 text-xs space-y-2.5 shrink-0 shadow-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-amber-900 text-sm">Atenção ao conectar com o Realtime Database:</p>
              <p className="text-slate-700 leading-relaxed">{error}</p>
            </div>
          </div>
          <div className="bg-white/90 p-3.5 rounded-xl border border-amber-200/80 text-[11.5px] text-slate-700 space-y-1.5">
            <p className="font-semibold text-slate-900">Como ativar o Realtime Database no Firebase Console:</p>
            <ol className="list-decimal list-inside space-y-1 ml-1 leading-normal">
              <li>Acesse o <strong>Firebase Console</strong> (<a href="https://console.firebase.google.com" target="_blank" rel="noreferrer" className="text-indigo-600 underline">console.firebase.google.com</a>) e abra seu projeto.</li>
              <li>No menu lateral esquerdo, vá em <strong>Criação &gt; Realtime Database</strong> e clique no botão <strong>"Criar banco de dados"</strong>.</li>
              <li>Escolha a região (ex: Estados Unidos ou a padrão) e conclua a criação.</li>
              <li>Copie a URL exibida no topo do console (geralmente termina com <code>.firebaseio.com</code> ou <code>.firebasedatabase.app</code>) e cole no seu arquivo <code>.env</code> na chave <code>VITE_FIREBASE_DATABASE_URL</code>.</li>
              <li>Na aba <strong>Regras</strong> do Realtime Database, cole o conteúdo de <code>database.rules.json</code> e clique em <strong>Publicar</strong>.</li>
            </ol>
          </div>
        </div>
      )}


      {/* Caixa de Mensagens */}
      <div className="flex-1 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 overflow-y-auto flex flex-col gap-3.5">
        {loadingMessages ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-2" />
            <p className="text-xs font-medium">Sincronizando com Realtime Database...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Nenhum comentário por enquanto</h3>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              Envie uma mensagem abaixo para iniciar a conversa e contar como está sendo manter seus hábitos!
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.userId === currentUser?.uid;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-full`}
              >
                {/* Remetente & Horário */}
                <div className="flex items-center gap-1.5 px-1 mb-1 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {isMe ? 'Você' : msg.userName || 'Membro'}
                  </span>
                  <span>•</span>
                  <span>
                    {formatDate(msg.timestamp)} {formatTime(msg.timestamp)}
                  </span>
                </div>

                {/* Balão da Mensagem */}
                <div
                  className={`relative group max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 shadow-xs text-xs sm:text-sm leading-relaxed break-words ${
                    isMe
                      ? 'bg-indigo-600 text-white rounded-tr-xs'
                      : 'bg-slate-100 text-slate-800 border border-slate-200/70 rounded-tl-xs'
                  }`}
                >
                  {/* Badge de Hábito Comentado (se houver) */}
                  {msg.habitTitle && (
                    <div
                      className={`mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        isMe
                          ? 'bg-indigo-700/80 text-indigo-100 border-indigo-400/40'
                          : 'bg-white text-indigo-700 border-indigo-100 shadow-xs'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        Hábito: <strong>{msg.habitTitle}</strong>
                        {msg.habitCategory && ` (${msg.habitCategory})`}
                      </span>
                    </div>
                  )}

                  {/* Texto da mensagem */}
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {/* Botão de Excluir Mensagem (apenas do próprio usuário) */}
                  {isMe && (
                    <button
                      onClick={() => handleDeleteMessage(msg.id)}
                      title="Excluir mensagem"
                      className="opacity-0 group-hover:opacity-100 transition-opacity absolute -left-8 top-2 p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Barra de Vinculação de Hábito & Envio */}
      <div className="mt-3 bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs shrink-0">
        {/* Seletor / Tag de Hábito Ativo */}
        <div className="flex flex-wrap items-center gap-2 mb-2 pb-2 border-b border-slate-100 text-xs">
          <span className="text-slate-400 flex items-center gap-1 font-medium text-[11px]">
            <Tag className="w-3 h-3" /> Comentando sobre:
          </span>

          {activeHabit ? (
            <div className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-semibold">
              <span className="truncate max-w-[200px]">{activeHabit.title}</span>
              <button
                type="button"
                onClick={() => {
                  setActiveHabit(null);
                  if (onClearSelectedHabit) onClearSelectedHabit();
                }}
                className="hover:text-indigo-900 cursor-pointer"
                title="Remover hábito vinculado"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <select
              value=""
              onChange={(e) => {
                const habit = userHabits.find((h) => h.id === e.target.value);
                if (habit) setActiveHabit(habit);
              }}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">Vincular a um dos seus hábitos (opcional)...</option>
              {userHabits.map((habit) => (
                <option key={habit.id} value={habit.id}>
                  {habit.title} ({habit.category})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Input e Botão de Envio */}
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <input
            type="text"
            placeholder={
              activeHabit
                ? `Escreva um comentário sobre "${activeHabit.title}"...`
                : 'Escreva um comentário sobre sua rotina, dicas ou hábitos...'
            }
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={sending}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
          />

          <button
            type="submit"
            disabled={sending || !inputText.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Enviar</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
