const request = require('supertest');
const sinon = require('sinon');
const {expect} = require('chai');

const app = require('../../../rest/app');

describe('User Controller', () => {
    describe('POST /api/users/register', () => {
        it('Quando o registro do usuário é bem-sucedido o retorno será 201', async () => {
            const userData = {
                name: "Julia",
                email: "julia@gmail.com",
                password: "123456"
            };

            const response = await request(app)
                .post('/api/users/register')
                .send(userData);

            expect(response.status).to.equal(201);
            expect(response.body.user).to.have.property('name', userData.name);
            expect(response.body.user).to.have.property('email', userData.email);
        });

        it('Quando o email já está cadastrado retorna 400', async () => {
            const userData = {
                name: "Alice",
                email: "alice@email.com",
                password: "123456"
            };

            const response = await request(app)
                .post('/api/users/register')
                .send(userData);

            expect(response.status).to.equal(400);
            expect(response.body).to.have.property('error', 'Email já cadastrado');
        });

    });    

    describe('POST /api/users/login', () => {
        it('Quando o login é bem-sucedido o retorno será 200', async () => {
            const userData = {
                name: "Maria",
                email: "maria@gmail.com",
                password: "123456"
            };

            const response = await request(app)
                .post('/api/users/login')
                .send(userData);

            expect(response.status).to.equal(200);
            expect(response.body).to.have.property('token');
        });

        it('Quando as credenciais estão incorretas retorna 401', async () => {
            const userData = {
                name: "João",
                email: "joaa@gmail.com",
                password: "12345911111"
            };

            const response = await request(app)
                .post('/api/users/login')
                .send(userData);

            expect(response.status).to.equal(401);
            expect(response.body).to.have.property('error', 'Credenciais inválidas');
        });
    });
});
