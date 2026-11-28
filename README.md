# HabitFlow - Rastreador de Hábitos Pessoais

Aplicativo pessoal desenvolvido com **React**, **Tailwind CSS** e **Firebase** (Authentication e Cloud Firestore), projetado para atender aos requisitos da disciplina de Desenvolvimento Híbrido.

## Equipe Desenvolvedora:
| Nome | Matrícula |
| :--- | :--- |
| Beatriz Barros de Azevedo | 1250202763 |
| Maria Eduarda Caetana | 1250119964 |
| João Pedro Sousa Martinho | 1250122308 |
---

## Requisitos Atendidos

| Requisito | Como foi implementado |
| :--- | :--- |
| **Autenticação** | Cadastro, login e logout com **Firebase Authentication** (Email/Senha), com persistência de sessão e tratamento de erros amigável. |
| **Persistência** | Dados salvos no **Cloud Firestore** com sincronização em tempo real (`onSnapshot`). |
| **Dados Privados** | Cada hábito gravado recebe o `userId` do usuário autenticado. Consultas e regras de segurança (`firestore.rules`) garantem isolamento total de dados entre usuários. |
| **CRUD Mínimo** | **CRUD Completo**: Criar hábitos, Listar com filtros e busca, Atualizar/Concluir e Excluir. |
| **Interface Funcional** | Telas de Login, Cadastro e Dashboard moderno, responsivo (mobile-first) com métricas de progresso. |
| **Chat em Tempo Real** | Comunidade de hábitos integrada com **Firebase Realtime Database** (`onValue`, `push`), permitindo comentar e vincular hábitos com histórico persistente. |


---

## Como Executar o Projeto

### 1. Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 18 ou superior instalada).


### 2. Instalar dependências
```bash
npm install
```


---

## Configuração do Firebase Console (Passo a Passo)

Para que a autenticação e o banco de dados funcionem, configure um projeto gratuito no Firebase:

### Passo 1: Criar o Projeto
1. Acesse o [Firebase Console](https://console.firebase.google.com/).
2. Clique em **"Adicionar projeto"** (ou "Criar projeto").
3. Digite o nome do projeto (ex: `habitflow-app`) e clique em **Continuar**.
4. Desative o Google Analytics (opcional) e clique em **Criar projeto**.

### Passo 2: Ativar o Firebase Authentication
1. No menu lateral esquerdo, clique em **Criação** > **Authentication**.
2. Clique em **Começar**.
3. Na aba **Método de login**, selecione **E-mail/senha**.
4. Ative a primeira opção (**E-mail/senha**) e clique em **Salvar**.

### Passo 3: Ativar o Cloud Firestore
1. No menu lateral esquerdo, clique em **Criação** > **Firestore Database**.
2. Clique em **Criar banco de dados**.
3. Escolha o local do servidor (ex: `southamerica-east1` em São Paulo ou `us-central1`) e clique em **Avançar**.
4. Selecione **Iniciar no modo de teste** (ou modo de produção) e clique em **Criar**.
5. Vá na aba **Regras** do Firestore no console e cole o conteúdo do arquivo `firestore.rules` deste repositório:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /habits/{habitId} {
      allow read: if request.auth != null && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
      allow update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```
6. Clique em **Publicar**.

### Passo 4: Ativar o Realtime Database
1. No menu lateral esquerdo, clique em **Criação** > **Realtime Database**.
2. Clique em **Criar banco de dados**.
3. Selecione a localização (ex: `Estados Unidos (us-central1)`).
4. Selecione **Iniciar no modo bloqueado** (ou teste) e clique em **Ativar**.
5. Na aba **Regras**, cole o conteúdo do arquivo `database.rules.json` deste repositório e clique em **Publicar**:
```json
{
  "rules": {
    "messages": {
      ".read": "auth != null",
      ".indexOn": ["timestamp"],
      "$messageId": {
        ".write": "auth != null && (!data.exists() || data.child('userId').val() === auth.uid)",
        ".validate": "!newData.exists() || (newData.hasChildren(['userId', 'userName', 'text', 'timestamp']) && newData.child('userId').val() === auth.uid)"
      }
    }
  }
}
```

### Passo 5: Obter as credenciais da Web App
1. No menu lateral, clique na **engrenagem** ⚙️ ao lado de "Visão geral do projeto" > **Configurações do projeto**.
2. Na aba **Geral**, desça até a seção "Seus aplicativos" e clique no ícone da Web (**`</>`**).
3. Insira o apelido do app (ex: `HabitFlow Web`) e clique em **Registrar app**.
4. Você verá o bloco `firebaseConfig` com as chaves:
```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "seu-app.firebaseapp.com",
  projectId: "seu-app",
  storageBucket: "seu-app.firebasestorage.app",
  messagingSenderId: "123456789...",
  appId: "1:123456789:web:...",
  databaseURL: "https://seu-app-default-rtdb.firebaseio.com"
};
```

---

## Configurando as Variáveis de Ambiente (`.env`)

Crie ou edite o arquivo `.env` na raiz do projeto preenchendo as chaves obtidas no Firebase Console:

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=seu-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=seu-app
VITE_FIREBASE_STORAGE_BUCKET=seu-app.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789...
VITE_FIREBASE_APP_ID=1:123456789:web:...
VITE_FIREBASE_DATABASE_URL=https://seu-app-default-rtdb.firebaseio.com
```


---

## Iniciando o Servidor de Desenvolvimento

Execute no terminal:
```bash
npm run dev
```

Abra o navegador no endereço exibido no terminal (geralmente `http://localhost:5173`).

---

## Estrutura de Arquivos

```
trabalho01/
├── src/
│   ├── components/
│   │   ├── FirebaseBanner.jsx    # Alerta visual caso o .env não esteja configurado
│   │   ├── HabitCard.jsx         # Card de hábito (toggle, edição, exclusão e atalho de chat)
│   │   ├── HabitModal.jsx        # Modal para criar e editar hábitos
│   │   ├── Navbar.jsx            # Cabeçalho com abas ("Hábitos" e "Chat") e logout
│   │   └── StatsOverview.jsx     # Resumo e barra de progresso dos hábitos
│   ├── contexts/
│   │   └── AuthContext.jsx       # Provedor global de estado de autenticação
│   ├── pages/
│   │   ├── Dashboard.jsx         # Tela principal com hábitos em tempo real
│   │   ├── ChatPage.jsx          # Chat da comunidade em tempo real (Realtime Database)
│   │   ├── Login.jsx             # Tela de login com validação
│   │   └── Register.jsx          # Tela de cadastro com validação
│   ├── services/
│   │   ├── firebase.js           # Inicialização do SDK Firebase (Auth, Firestore e Realtime DB)
│   │   ├── habitsService.js      # Funções de CRUD no Firestore vinculadas ao UID
│   │   └── chatService.js        # Mensageria em tempo real com Firebase Realtime Database
│   ├── App.jsx                   # Roteamento condicional e controle de abas
│   ├── index.css                 # Importação do Tailwind CSS v4
│   └── main.jsx                  # Ponto de entrada React
├── database.rules.json           # Regras de segurança do Realtime Database
├── firestore.rules               # Regras de segurança de isolamento por usuário no Firestore
├── .env.example                  # Modelo de variáveis de ambiente
├── package.json
└── README.md
```

---

## Sistema de Chat em Tempo Real e Persistência no Logoff

### As mensagens se apagam quando o usuário faz logoff?
**Não, as mensagens não se apagam.**
* O **Firebase Realtime Database** é um banco de dados **persistente**.
* O termo **"Realtime" (tempo real)** se refere à tecnologia de sincronização de dados via WebSockets: quando uma mensagem é publicada, ela é entregue instantaneamente a todos os usuários conectados sem necessidade de recarregar a página.
* Ao clicar em **"Sair" (logoff)**, o usuário apenas encerra sua sessão de autenticação local. O histórico de mensagens fica armazenado na nuvem do Firebase e permanece disponível para quando os usuários retornarem.

---

## Como Testar o Chat e o Isolamento de Dados

1. **Testar o Chat em Tempo Real entre dois usuários**:
   - Abra duas janelas do navegador (uma normal e outra anônima).
   - Entre com o **Usuário A** na primeira e com o **Usuário B** na segunda.
   - Ambos clicam na aba **"Chat"** na barra de navegação.
   - Envie uma mensagem pelo Usuário A (opcionalmente vinculando a um dos seus hábitos).
   - Veja a mensagem aparecer instantaneamente na tela do Usuário B sem recarregar!
   - Teste o botão de **"Comentar no Chat"** direto pelo card de um hábito no Dashboard.
2. **Testar Persistência pós-logoff**:
   - Faça logout em ambas as contas clicando em **"Sair"**.
   - Faça login novamente com qualquer um dos usuários e acesse a aba **"Chat"**.
   - Observe que todas as mensagens continuam preservadas.
3. **Testar Isolamento dos Hábitos Pessoais**:
   - Na aba **"Hábitos"**, confirme que os hábitos do Usuário A continuam estritamente privados e não são exibidos para o Usuário B.

