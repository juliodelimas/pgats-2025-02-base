const chai = require('chai');
const sinon = require('sinon');
const supertest = require('supertest');
const app = require('../rest/app');
const { expect } = chai;

describe('Pagamento API', function() {
  afterEach(() => sinon.restore());

  it('deve realizar pagamento com sucesso', async function() {
    const loginRes = await supertest(app)
      .post('/api/users/login')
      .send({
        email: 'glaucia@email.com',
        password: '123456'
      });

    expect(loginRes.status).to.equal(200);
    expect(loginRes.body).to.have.property('token');
    const token = loginRes.body.token;

    const response = await supertest(app)
      .post('/api/checkout/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: 1, quantity: 1 }],
        freight: 10,
        paymentMethod: 'credit_card',
        cardData: { number: '1234123412341234', name: 'Glaucia', expiry: '12/30', cvv: '123' }
      });

    expect(response.status).to.be.oneOf([200, 201]);
    expect(response.body).to.have.property('valorFinal');
  });

  it('deve realizar pagamento autenticado com token', async function() {
    
    const loginRes = await supertest(app)
      .post('/api/users/login')
      .send({
        email: 'glaucia@email.com',
        password: '123456'
      });

    expect(loginRes.status).to.equal(200);
    expect(loginRes.body).to.have.property('token');
    const token = loginRes.body.token;
  
    const response = await supertest(app)
      .post('/api/checkout/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: 1, quantity: 2 }],
        freight: 15,
        paymentMethod: 'credit_card',
        cardData: { number: '4321432143214321', name: 'Glaucia', expiry: '11/29', cvv: '321' }
      });

    expect(response.status).to.be.oneOf([200, 201]);
    expect(response.body).to.have.property('valorFinal');
  });
});

