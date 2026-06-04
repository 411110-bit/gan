const cardList = document.getElementById('cardList');
const formTitle = document.getElementById('formTitle');
const wordInput = document.getElementById('wordInput');
const meaningInput = document.getElementById('meaningInput');
const posInput = document.getElementById('posInput');
const exampleInput = document.getElementById('exampleInput');
const rootInput = document.getElementById('rootInput');
const cardForm = document.getElementById('cardForm');
const newCardButton = document.getElementById('newCardButton');
const deleteCardButton = document.getElementById('deleteCardButton');

let cards = [];
let activeCardId = null;

function renderList() {
  cardList.innerHTML = '';
  cards.forEach(card => {
    const item = document.createElement('li');
    item.textContent = `${card.word} — ${card.partOfSpeech}`;
    item.dataset.id = card.id;
    item.addEventListener('click', () => selectCard(card.id));
    item.className = card.id === activeCardId ? 'active-item' : '';
    cardList.appendChild(item);
  });
}

function selectCard(id) {
  const card = cards.find(item => item.id === id);
  if (!card) return;
  activeCardId = id;
  formTitle.textContent = '編輯卡片';
  wordInput.value = card.word;
  meaningInput.value = card.meaning;
  posInput.value = card.partOfSpeech;
  exampleInput.value = card.example;
  rootInput.value = card.rootAnalysis;
  deleteCardButton.style.display = 'inline-flex';
  renderList();
}

function resetForm() {
  activeCardId = null;
  formTitle.textContent = '新增卡片';
  wordInput.value = '';
  meaningInput.value = '';
  posInput.value = '';
  exampleInput.value = '';
  rootInput.value = '';
  deleteCardButton.style.display = 'none';
  renderList();
}

async function loadCards() {
  const res = await fetch('/api/cards');
  cards = await res.json();
  renderList();
  if (cards.length > 0) {
    selectCard(cards[0].id);
  } else {
    resetForm();
  }
}

async function saveCard(data) {
  const url = activeCardId ? `/api/cards/${activeCardId}` : '/api/cards';
  const method = activeCardId ? 'PUT' : 'POST';
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

async function deleteCard() {
  if (!activeCardId) return;
  await fetch(`/api/cards/${activeCardId}`, { method: 'DELETE' });
  await loadCards();
}

cardForm.addEventListener('submit', async event => {
  event.preventDefault();
  const payload = {
    word: wordInput.value.trim(),
    meaning: meaningInput.value.trim(),
    partOfSpeech: posInput.value.trim(),
    example: exampleInput.value.trim(),
    rootAnalysis: rootInput.value.trim()
  };
  await saveCard(payload);
  await loadCards();
});

newCardButton.addEventListener('click', resetForm);
deleteCardButton.addEventListener('click', async () => {
  await deleteCard();
});

loadCards().catch(console.error);
