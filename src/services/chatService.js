import {
  ref,
  push,
  query,
  limitToLast,
  onValue,
  remove,
  serverTimestamp,
} from 'firebase/database';
import { rtdb } from './firebase';

const MESSAGES_REF = 'messages';

/**
 * Monitora o estado da conexão com o Realtime Database
 * @param {Function} onChange Callback recebendo boolean (true se conectado, false se desconectado)
 * @returns {Function} Função para cancelar o listener
 */
export function subscribeToConnectionState(onChange) {
  if (!rtdb) {
    onChange(false);
    return () => {};
  }
  const connectedRef = ref(rtdb, '.info/connected');
  return onValue(connectedRef, (snapshot) => {
    onChange(Boolean(snapshot.val()));
  });
}

/**
 * Envia uma mensagem para o Realtime Database
 * @param {Object} currentUser Usuário autenticado
 * @param {Object} data Dados da mensagem: text, habitTitle, habitCategory
 */
export async function sendMessage(currentUser, { text, habitTitle = null, habitCategory = null }) {
  if (!rtdb) {
    throw new Error('Realtime Database não inicializado no projeto.');
  }

  if (!currentUser?.uid) {
    throw new Error('Usuário precisa estar autenticado para enviar mensagens.');
  }

  const trimmedText = text.trim();
  if (!trimmedText) {
    throw new Error('A mensagem não pode estar vazia.');
  }

  const messagesRef = ref(rtdb, MESSAGES_REF);
  const messageData = {
    userId: currentUser.uid,
    userName: currentUser.displayName || currentUser.email?.split('@')[0] || 'Usuário',
    userEmail: currentUser.email || '',
    text: trimmedText,
    habitTitle: habitTitle || null,
    habitCategory: habitCategory || null,
    timestamp: serverTimestamp(),
  };

  // Timeout para evitar que a promessa trave caso o banco retorne 404 ou não esteja criado no Console
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(
        new Error(
          'Tempo limite excedido ao enviar mensagem. O Realtime Database parece não estar ativo ou não foi criado no Firebase Console.'
        )
      );
    }, 7000);
  });

  return await Promise.race([push(messagesRef, messageData), timeoutPromise]);
}

/**
 * Escuta mensagens em tempo real do Realtime Database
 * @param {Function} onUpdate Callback acionado com a lista de mensagens atualizadas
 * @param {Function} onError Callback de erro
 * @returns {Function} Função de cancelamento da inscrição (unsubscribe)
 */
export function subscribeToMessages(onUpdate, onError) {
  if (!rtdb) {
    if (onError) onError(new Error('Realtime Database não inicializado.'));
    return () => {};
  }

  const messagesQuery = query(ref(rtdb, MESSAGES_REF), limitToLast(100));

  let receivedInitial = false;
  const timeoutId = setTimeout(() => {
    if (!receivedInitial && onError) {
      onError(
        new Error(
          'O Realtime Database não respondeu no tempo esperado. Verifique se o banco foi criado no Firebase Console e se a URL configurada no .env está correta.'
        )
      );
    }
  }, 6000);

  const unsubscribe = onValue(
    messagesQuery,
    (snapshot) => {
      receivedInitial = true;
      clearTimeout(timeoutId);
      const messagesList = [];
      snapshot.forEach((childSnapshot) => {
        messagesList.push({
          id: childSnapshot.key,
          ...childSnapshot.val(),
        });
      });
      onUpdate(messagesList);
    },
    (error) => {
      receivedInitial = true;
      clearTimeout(timeoutId);
      console.error('Erro ao escutar mensagens do Realtime Database:', error);
      if (onError) onError(error);
    }
  );

  return () => {
    clearTimeout(timeoutId);
    unsubscribe();
  };
}

/**
 * Remove uma mensagem do chat (apenas o autor ou admin)
 * @param {string} messageId ID da mensagem no nó /messages
 */
export async function deleteMessage(messageId) {
  if (!rtdb) {
    throw new Error('Realtime Database não inicializado.');
  }
  const messageRef = ref(rtdb, `${MESSAGES_REF}/${messageId}`);
  return await remove(messageRef);
}

