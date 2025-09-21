const products = require('../models/product');
const users = require('../models/user');

function calculateTotal(items, freight, paymentMethod) {
  let total = 0;
  for (const item of items) {
    const product = products.find(p => p.id === item.productId);
    if (!product) throw new Error('Produto não encontrado');
    total += product.price * item.quantity;
  }
  total += freight;
  if (paymentMethod === 'credit_card') {
    total *= 0.95; 
  }
  return parseFloat(total.toFixed(2));
}

function checkout(userId, items, freight, paymentMethod, cardData) {
  if (paymentMethod === 'credit_card' && !cardData) {
    throw new Error('Dados do cartão obrigatórios para pagamento com cartão');
  }
  
  const total = calculateTotal(items, freight, paymentMethod);
  let mensagem;
  if (paymentMethod === 'boleto') {
    mensagem = 'Checkout realizado com sucesso via boleto';
  } else if (paymentMethod === 'cartao' || paymentMethod === 'credit_card') {
    mensagem = 'Checkout realizado com sucesso via cartão';
  } else {
    mensagem = 'Checkout realizado';
  }
    return {
      freight,
      items,
      paymentMethod,
      userId,
      total,
      valorFinal: total
    };
  };

module.exports = { calculateTotal, checkout };