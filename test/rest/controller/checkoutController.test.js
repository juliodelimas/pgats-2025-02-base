const request = require('supertest');
const sinon = require('sinon');
const {expect} = require('chai');

const app = require('../../../rest/app');
let token;

describe('Checkout Controller', () => {
    describe('POST /api/checkout', () => {

        beforeEach(async () => {
            const respostaLogin = await request(app)
                .post('/api/users/login')
                .send({
                    email: "maria@gmail.com",
                    password: "123456"
                });

            token = respostaLogin.body.token;

        });

        it('Quando o checkout é bem-sucedido o retorno será 200', async () => {
            const checkoutData = {
                items: [
                    {
                        productId: 1,
                        quantity: 2
                    }
                ],
                freight: 15,
                paymentMethod: 'credit_card',
                cardData: {
                    number: '4111111111111111',
                    name: 'Erika Dias',
                    expiry: '12/32',
                    cvv: '123'
                }
            };

            const response = await request(app)
                .post('/api/checkout')
                .set('Authorization', `Bearer ${token}`)
                .send(checkoutData);

            expect(response.status).to.equal(200);
        });

        it('Quando o checkout falha por dados inválidos retorna 400', async () => {
            const checkoutData = {
                items: [
                    {
                        productId: 999, // Produto inválido
                        quantity: 2
                    }
                ],
                freight: 15,
                paymentMethod: 'credit_card',
                cardData: {
                    number: '4111111111111111',
                    name: 'Erika Dias',
                    expiry: '12/32',
                    cvv: '123'
                }
            };

            const response = await request(app)
                .post('/api/checkout')
                .set('Authorization', `Bearer ${token}`)
                .send(checkoutData);

            expect(response.status).to.equal(400);
            expect(response.body).to.have.property('error', 'Produto não encontrado');
        });


        it('Quando o checkout não é autorizado retorna 401', async () => {
            const checkoutData = {
                items: [
                    {
                        productId: 1,
                        quantity: 2
                    }
                ],
                freight: 15,
                paymentMethod: 'credit_card',
                cardData: {
                    number: '4111111111111111',
                    name: 'Erika Dias',
                    expiry: '12/32',
                    cvv: '123'
                }
            };

            const response = await request(app)
                .post('/api/checkout')
                .set('Authorization', `Bearer ${token}invalid`)
                .send(checkoutData);

            expect(response.status).to.equal(401);
            
        });
    });
});