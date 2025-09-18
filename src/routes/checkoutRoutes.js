const express = require('express');
const router = express.Router();
import checkoutController from '../controllers/checkoutController.js';

router.post('/', checkoutController.checkout);

export default router;
