import { registerUser, authenticate, verifyToken, findUserByEmail } 
  from '../services/userService.js';   

const userController = {
  register: (req, res) => {
    const { name, email, password } = req.body;
    const user = registerUser(name, email, password);
    if (!user) return res.status(400).json({ error: 'Email já cadastrado' });
    res.status(201).json({ user });
  },

  login: (req, res) => {
    const { email, password } = req.body;
    const result = authenticate(email, password);
    if (!result) return res.status(401).json({ error: 'Credenciais inválidas' });
    res.json(result);
  },

  profile: (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    const userData = verifyToken(token);
    if (!userData) return res.status(401).json({ error: 'Token inválido' });
    const user = findUserByEmail(userData.email);
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json({ id: user.id, name: user.name, email: user.email });
  }
};

export default userController;
