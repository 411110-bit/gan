const card = document.getElementById('wordCard');
const wordText = document.getElementById('wordText');
const meaningText = document.getElementById('meaningText');
const posText = document.getElementById('posText');
const exampleText = document.getElementById('exampleText');
const rootText = document.getElementById('rootText');
const prevCardBtn = document.getElementById('prevCardBtn');
const nextCardBtn = document.getElementById('nextCardBtn');

let cards = [];
let currentIndex = 0;

async function loadCards() {
  try {
    const res = await fetch('/api/cards');
    cards = await res.json();
    if (!Array.isArray(cards) || cards.length === 0) {
      wordText.textContent = '尚無卡片資料';
      meaningText.textContent = '請前往管理頁面新增單字卡。';
      posText.textContent = '';
      exampleText.textContent = '';
      rootText.textContent = '';
      return;
    }
    currentIndex = 0;
    renderCard();
  } catch (error) {
    wordText.textContent = '讀取失敗';
    meaningText.textContent = '無法取得卡片資料，請稍後重試。';
    posText.textContent = '';
    exampleText.textContent = '';
    rootText.textContent = '';
    console.error(error);
  }
}

function renderCard() {
  const cardData = cards[currentIndex];
  if (!cardData) return;
  wordText.textContent = cardData.word;
  meaningText.textContent = cardData.meaning;
  posText.textContent = cardData.partOfSpeech;
  exampleText.textContent = cardData.example;
  rootText.textContent = cardData.rootAnalysis;
  card.classList.remove('flipped');
}

prevCardBtn.addEventListener('click', () => {
  if (cards.length === 0) return;
  currentIndex = (currentIndex - 1 + cards.length) % cards.length;
  renderCard();
});

nextCardBtn.addEventListener('click', () => {
  if (cards.length === 0) return;
  currentIndex = (currentIndex + 1) % cards.length;
  renderCard();
});

card.addEventListener('click', () => {
  card.classList.toggle('flipped');
});

card.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    card.classList.toggle('flipped');
  }
});

card.setAttribute('tabindex', '0');
card.setAttribute('role', 'button');
card.setAttribute('aria-label', '翻轉單字卡片以查看中文解釋和例句');

loadCards();
