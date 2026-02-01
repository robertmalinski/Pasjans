const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const SUIT_SYMBOLS = {
    'hearts': '♥',
    'diamonds': '♦',
    'clubs': '♣',
    'spades': '♠'
};

const SUIT_COLORS = {
    'hearts': 'red',
    'diamonds': 'red',
    'clubs': 'black',
    'spades': 'black'
};

class Card {
    constructor(suit, value) {
        this.suit = suit;
        this.value = value;
        this.faceUp = false;
        this.element = null;
    }

    getColor() {
        return SUIT_COLORS[this.suit];
    }

    getSymbol() {
        return SUIT_SYMBOLS[this.suit];
    }
}

class Deck {
    constructor() {
        this.cards = [];
        this.createDeck();
    }

    createDeck() {
        this.cards = [];
        for (let suit of SUITS) {
            for (let value of VALUES) {
                this.cards.push(new Card(suit, value));
            }
        }
    }

    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    draw() {
        return this.cards.pop();
    }
}

// DOM Elements
let stockElement, wasteElement, tableauElements, foundationElements;

if (typeof document !== 'undefined') {
    stockElement = document.getElementById('stock');
    wasteElement = document.getElementById('waste');
    tableauElements = [
        document.getElementById('tableau-1'),
        document.getElementById('tableau-2'),
        document.getElementById('tableau-3'),
        document.getElementById('tableau-4'),
        document.getElementById('tableau-5'),
        document.getElementById('tableau-6'),
        document.getElementById('tableau-7')
    ];
    foundationElements = [
        document.getElementById('foundation-1'),
        document.getElementById('foundation-2'),
        document.getElementById('foundation-3'),
        document.getElementById('foundation-4')
    ];
}

let deck;
let tableau = [[], [], [], [], [], [], []];
let stock = [];
let waste = [];
let foundations = [[], [], [], []];

// Drag and Drop state
let draggedCards = [];
let sourcePileType = '';
let sourcePileIndex = -1;

function createCardElement(card) {
    const div = document.createElement('div');
    div.classList.add('card');
    div.dataset.suit = card.suit;
    div.dataset.value = card.value;
    div.dataset.color = card.getColor();

    if (!card.faceUp) {
        div.classList.add('back');
    } else {
        div.classList.add(card.getColor());
        div.innerHTML = `
            <div class="top-left">${card.value} ${card.getSymbol()}</div>
            <div class="center-suit">${card.getSymbol()}</div>
            <div class="bottom-right">${card.value} ${card.getSymbol()}</div>
        `;
        div.draggable = true;
        div.addEventListener('dragstart', handleDragStart);
        div.addEventListener('dblclick', handleDoubleClick);
    }

    // Store the card object in the DOM element for easy access
    div.cardObj = card;
    card.element = div;

    return div;
}

function renderTableau() {
    tableauElements.forEach((col, index) => {
        col.innerHTML = '';
        tableau[index].forEach((card, cardIndex) => {
            const cardEl = createCardElement(card);
            cardEl.style.top = `${cardIndex * 20}px`; // Cascade effect
            col.appendChild(cardEl);
        });
    });
}

function renderStock() {
    stockElement.innerHTML = '';
    if (stock.length > 0) {
        // Just show a card back
        const cardEl = document.createElement('div');
        cardEl.classList.add('card', 'back');
        stockElement.appendChild(cardEl);
    }
}

function renderWaste() {
    wasteElement.innerHTML = '';
    if (waste.length > 0) {
        const topCard = waste[waste.length - 1];
        topCard.faceUp = true; // Ensure it's face up
        const cardEl = createCardElement(topCard);
        wasteElement.appendChild(cardEl);
    }
}

function deal() {
    deck = new Deck();
    deck.shuffle();

    tableau = [[], [], [], [], [], [], []];
    stock = [];
    waste = [];
    foundations = [[], [], [], []];

    // Deal to Tableau
    for (let i = 0; i < 7; i++) {
        for (let j = i; j < 7; j++) {
            let card = deck.draw();
            if (i === j) {
                card.faceUp = true; // Top card is face up
            }
            tableau[j].push(card);
        }
    }

    // Remaining to Stock
    while (deck.cards.length > 0) {
        stock.push(deck.draw());
    }

    renderTableau();
    renderStock();
    renderWaste();
    renderFoundations();
}

function renderFoundations() {
    foundationElements.forEach((el, index) => {
        el.innerHTML = '';
        const pile = foundations[index];
        if (pile.length > 0) {
            const topCard = pile[pile.length - 1];
            const cardEl = createCardElement(topCard);
            // Foundations usually stack exactly on top, so position absolute 0,0 is fine or just append
            // CSS handles pile position relative, card absolute.
            el.appendChild(cardEl);
        }
    });
}

function getValueRank(value) {
    if (value === 'A') return 1;
    if (value === 'J') return 11;
    if (value === 'Q') return 12;
    if (value === 'K') return 13;
    return parseInt(value);
}

function handleDragStart(e) {
    e.stopPropagation();
    const cardDiv = e.target.closest('.card');
    if (!cardDiv || !cardDiv.cardObj.faceUp) return;

    const parent = cardDiv.parentElement;
    draggedCards = [];

    if (parent.id === 'waste') {
        draggedCards = [waste[waste.length-1]];
        sourcePileType = 'waste';
        sourcePileIndex = 0;
    } else if (parent.classList.contains('foundation')) {
        const index = parseInt(parent.id.split('-')[1]) - 1;
        draggedCards = [foundations[index][foundations[index].length-1]];
        sourcePileType = 'foundation';
        sourcePileIndex = index;
    } else if (parent.classList.contains('tableau-column')) {
        const colIndex = parseInt(parent.id.split('-')[1]) - 1;
        const pile = tableau[colIndex];
        const cardIndex = pile.indexOf(cardDiv.cardObj);

        draggedCards = pile.slice(cardIndex);
        sourcePileType = 'tableau';
        sourcePileIndex = colIndex;
    }

    e.dataTransfer.setData('text/plain', 'card');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDrop(e, targetType, targetIndex) {
    if (draggedCards.length === 0) return;

    const firstCard = draggedCards[0];
    let success = false;

    if (targetType === 'tableau') {
        const pile = tableau[targetIndex];
        const topCard = pile.length > 0 ? pile[pile.length-1] : null;

        if (validateTableauMove(firstCard, topCard)) {
            executeMove(targetType, targetIndex);
            success = true;
        }
    } else if (targetType === 'foundation') {
        if (draggedCards.length > 1) return;

        const pile = foundations[targetIndex];
        const topCard = pile.length > 0 ? pile[pile.length-1] : null;

        if (validateFoundationMove(firstCard, topCard)) {
             executeMove(targetType, targetIndex);
             success = true;
        }
    }
}

function validateTableauMove(card, targetTopCard) {
    if (!targetTopCard) {
        return card.value === 'K';
    }
    const colorMatch = card.getColor() !== targetTopCard.getColor();
    const rankMatch = getValueRank(card.value) === getValueRank(targetTopCard.value) - 1;
    return colorMatch && rankMatch;
}

function validateFoundationMove(card, targetTopCard) {
    if (!targetTopCard) {
        return card.value === 'A';
    }
    const suitMatch = card.suit === targetTopCard.suit;
    const rankMatch = getValueRank(card.value) === getValueRank(targetTopCard.value) + 1;
    return suitMatch && rankMatch;
}

function executeMove(targetType, targetIndex) {
    // Remove from source
    if (sourcePileType === 'waste') {
        waste.pop();
    } else if (sourcePileType === 'foundation') {
        foundations[sourcePileIndex].pop();
    } else if (sourcePileType === 'tableau') {
        const pile = tableau[sourcePileIndex];
        // Remove the dragged cards (they are at the end)
        pile.splice(pile.length - draggedCards.length, draggedCards.length);

        // Flip new top card if face down
        if (pile.length > 0 && !pile[pile.length-1].faceUp) {
            pile[pile.length-1].faceUp = true;
        }
    }

    // Add to target
    if (targetType === 'tableau') {
        tableau[targetIndex].push(...draggedCards);
    } else if (targetType === 'foundation') {
        foundations[targetIndex].push(draggedCards[0]);
    }

    // Render
    renderStock();
    renderWaste();
    renderTableau();
    renderFoundations();
    checkWin();
}

function checkWin() {
    let total = 0;
    foundations.forEach(pile => total += pile.length);
    if (total === 52) {
        setTimeout(() => alert('Gratulacje! Wygrałeś!'), 100);
    }
}

function handleDoubleClick(e) {
    e.stopPropagation();
    const cardDiv = e.target.closest('.card');
    if (!cardDiv || !cardDiv.cardObj.faceUp) return;

    const card = cardDiv.cardObj;
    const parent = cardDiv.parentElement;

    // Determine source
    if (parent.id === 'waste') {
        // Can only move top card of waste
        if (waste.length === 0 || waste[waste.length-1] !== card) return;
        sourcePileType = 'waste';
        sourcePileIndex = 0;
        draggedCards = [card];
    } else if (parent.classList.contains('tableau-column')) {
        const colIndex = parseInt(parent.id.split('-')[1]) - 1;
        const pile = tableau[colIndex];
        // Can only move top card of tableau to foundation
        if (pile.length === 0 || pile[pile.length-1] !== card) return;
        sourcePileType = 'tableau';
        sourcePileIndex = colIndex;
        draggedCards = [card];
    } else {
        return;
    }

    // Try to move to any foundation
    for (let i = 0; i < 4; i++) {
         const pile = foundations[i];
         const topCard = pile.length > 0 ? pile[pile.length-1] : null;
         if (validateFoundationMove(card, topCard)) {
             executeMove('foundation', i);
             break;
         }
    }
}

function setupEventListeners() {
    stockElement.addEventListener('click', () => {
        if (stock.length > 0) {
            const card = stock.pop();
            card.faceUp = true;
            waste.push(card);
            renderStock();
            renderWaste();
        } else if (waste.length > 0) {
            while (waste.length > 0) {
                const card = waste.pop();
                card.faceUp = false;
                stock.push(card);
            }
            renderStock();
            renderWaste();
        }
    });

    // Drag and Drop listeners
    tableauElements.forEach((col, index) => {
        col.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });

        col.addEventListener('drop', (e) => {
            e.preventDefault();
            handleDrop(e, 'tableau', index);
        });
    });

    foundationElements.forEach((found, index) => {
        found.addEventListener('dragover', (e) => {
             e.preventDefault();
        });
        found.addEventListener('drop', (e) => {
            e.preventDefault();
            handleDrop(e, 'foundation', index);
        });
    });
}

// Initialize
// Check if running in browser
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        deal();
        setupEventListeners();
    });
}

// Export for testing if module is used (but here we are using script tag, so we might need a workaround for node testing)
if (typeof module !== 'undefined') {
    module.exports = { Deck, Card, SUITS, VALUES };
}
