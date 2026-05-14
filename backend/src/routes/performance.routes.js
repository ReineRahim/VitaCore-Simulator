const express = require('express');
const auth = require('../middleware/auth');
const { create, getMine, getForUser, getByAttemptId, getLatestForUserScenario } = require('../controllers/performance.controller');

const router = express.Router();

router.post('/', auth, create);
router.get('/me', auth, getMine);
router.get('/user/:userId', auth, getForUser);
router.get('/attempt/:attemptId', auth, getByAttemptId);
router.get('/latest/:userId', auth, getLatestForUserScenario);

module.exports = router;
