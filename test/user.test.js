
const chai = require('chai');
const sinon = require('sinon');
const supertest = require('supertest');
const app = require('../rest/app');
const { expect } = chai;

describe('User API', function() {
  it('deve registrar usuário novo 201', async function() {
    const response = await supertest(app)
      .post('/api/users/register')
      .send({ 
        name: 'guilherme',
        email: 'guilherme@email.com',
        password: '123456'
      });

    expect(response.status).to.equal(201);
    expect(response.body.user).to.have.property('name', 'guilherme');
    expect(response.body.user).to.have.property('email', 'guilherme@email.com');
  });

  it('Email já cadastrado 400', async function() { 
    const response = await supertest(app)
      .post('/api/users/register')
      .send({ 
        name: 'Glaucia',
        email: 'glaucia@email.com',
        password: '123456'
      });     

    expect(response.status).to.equal(400);
    expect(response.body).to.have.property('error');
  });

  it('deve autenticar usuário existente 200', async function() {
    const response = await supertest(app)
      .post('/api/users/login')
      .send({
        email: 'glaucia@email.com',
        password: '123456'
      });

    expect(response.status).to.equal(200);
    expect(response.body).to.have.property('token');
  });

  it('Credenciais inválidas 401', async function() {
    const response = await supertest(app)
      .post('/api/users/login')
      .send({
        email: 'glaucia@email.com',
        password: '654321'
      });

    expect(response.status).to.equal(401);
    expect(response.body).to.have.property('error');
  });

  it('acessar rota protegida com token', async function() {
    const loginRes = await supertest(app)
      .post('/api/users/login')
      .send({
        email: 'glaucia@email.com',
        password: '123456'
      });

    expect(loginRes.status).to.equal(200);
    expect(loginRes.body).to.have.property('token');
    const token = loginRes.body.token;

    const profileRes = await supertest(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(profileRes.status).to.equal(200);
    expect(profileRes.body).to.have.property('email', 'glaucia@email.com');
  });
});

