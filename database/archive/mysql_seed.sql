-- =========================================
-- VitaCore MySQL Seed Data
-- =========================================
--
-- 7 Levels (Easy -> Hard) + Scenarios + Prerequisites
-- =========================================

USE vitacore;

-- -----------------------------
-- Schema updates for instructor & messaging system
-- -----------------------------

-- Add role column to users if missing
ALTER TABLE users
MODIFY COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user';

-- Grades table
CREATE TABLE IF NOT EXISTS grades (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    instructor_id   INT NOT NULL,
    user_id         INT NOT NULL,
    scenario_id     INT,
    grade           DECIMAL(5, 2) NOT NULL,
    feedback        TEXT,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)       REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (scenario_id)   REFERENCES scenarios(id) ON DELETE SET NULL,
    INDEX idx_grades_user       (user_id),
    INDEX idx_grades_instructor (instructor_id)
);

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT NOT NULL,
    instructor_id   INT NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_conversation (user_id, instructor_id),
    FOREIGN KEY (user_id)       REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_conversations_instructor (instructor_id)
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    conversation_id     INT NOT NULL,
    sender_id           INT NOT NULL,
    message_text        TEXT NOT NULL,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id)       REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_messages_conversation (conversation_id),
    INDEX idx_messages_created_at   (created_at)
);

-- -----------------------------
-- 1) LEVELS
-- -----------------------------
INSERT IGNORE INTO levels (title, description, order_num) VALUES
('Level 1: First Aid Foundations',    'Basic first aid steps, scene safety, and getting help.',          1),
('Level 2: Bleeding & Wounds',        'Minor wounds and severe bleeding control.',                       2),
('Level 3: Burns & Temperature Injuries', 'Burns and heat/cold related emergencies.',                    3),
('Level 4: Choking & Airway Emergencies', 'Airway support and choking response.',                        4),
('Level 5: CPR & AED',                'Core CPR actions and AED usage flow.',                            5),
('Level 6: Fractures & Trauma Safety','Injuries, immobilization, and safety decisions.',                 6),
('Level 7: Advanced Decision-Making', 'Multi-step scenarios and final integrated challenge.',             7);

-- -----------------------------
-- 2) SCENARIOS
-- -----------------------------

-- Level 1
INSERT IGNORE INTO scenarios (level_id, title, description, difficulty, estimated_minutes, content_json)
SELECT l.id, s.title, s.description, s.difficulty, s.estimated_minutes, s.content_json
FROM levels l
JOIN (
    SELECT 'Level 1: First Aid Foundations' AS level_title, 'Scene Safety Check'              AS title, 'Assess hazards and ensure the scene is safe before helping.'         AS description, 'easy'   AS difficulty, 5  AS estimated_minutes, '{"pass_score":70,"steps":[]}' AS content_json UNION ALL
    SELECT 'Level 1: First Aid Foundations', 'Check Responsiveness & Call Help',               'Check response and request emergency assistance.',                             'easy',   6,  '{"pass_score":70,"steps":[]}' UNION ALL
    SELECT 'Level 1: First Aid Foundations', 'Recovery Position Basics',                        'Place an unresponsive breathing person in recovery position.',                 'easy',   7,  '{"pass_score":70,"steps":[]}'
) s ON l.title = s.level_title;

-- Level 2
INSERT IGNORE INTO scenarios (level_id, title, description, difficulty, estimated_minutes, content_json)
SELECT l.id, s.title, s.description, s.difficulty, s.estimated_minutes, s.content_json
FROM levels l
JOIN (
    SELECT 'Level 2: Bleeding & Wounds' AS level_title, 'Minor Wound Care'                    AS title, 'Clean a minor wound and apply a basic dressing.'                      AS description, 'easy'   AS difficulty, 6  AS estimated_minutes, '{"pass_score":70,"steps":[]}' AS content_json UNION ALL
    SELECT 'Level 2: Bleeding & Wounds', 'Severe Bleeding: Direct Pressure',                   'Stop heavy bleeding using direct pressure safely.',                             'medium', 8,  '{"pass_score":70,"steps":[]}' UNION ALL
    SELECT 'Level 2: Bleeding & Wounds', 'Bandaging & Monitoring',                             'Apply bandage and monitor the person for shock signs.',                        'medium', 9,  '{"pass_score":70,"steps":[]}'
) s ON l.title = s.level_title;

-- Level 3
INSERT IGNORE INTO scenarios (level_id, title, description, difficulty, estimated_minutes, content_json)
SELECT l.id, s.title, s.description, s.difficulty, s.estimated_minutes, s.content_json
FROM levels l
JOIN (
    SELECT 'Level 3: Burns & Temperature Injuries' AS level_title, 'Minor Burns: Cooling & Covering' AS title, 'Cool the burn safely and protect the area.'                   AS description, 'medium' AS difficulty, 7  AS estimated_minutes, '{"pass_score":70,"steps":[]}' AS content_json UNION ALL
    SELECT 'Level 3: Burns & Temperature Injuries', 'Severe Burns: Safety Precautions',              'Recognize severe burns and apply correct precautions.',                  'medium', 9,  '{"pass_score":70,"steps":[]}' UNION ALL
    SELECT 'Level 3: Burns & Temperature Injuries', 'Heat Illness Recognition',                       'Identify heat exhaustion vs heat stroke and respond.',                   'medium', 10, '{"pass_score":70,"steps":[]}'
) s ON l.title = s.level_title;

-- Level 4
INSERT IGNORE INTO scenarios (level_id, title, description, difficulty, estimated_minutes, content_json)
SELECT l.id, s.title, s.description, s.difficulty, s.estimated_minutes, s.content_json
FROM levels l
JOIN (
    SELECT 'Level 4: Choking & Airway Emergencies' AS level_title, 'Adult Choking Response'   AS title, 'Support a choking adult and apply correct actions.'                  AS description, 'medium' AS difficulty, 8  AS estimated_minutes, '{"pass_score":70,"steps":[]}' AS content_json UNION ALL
    SELECT 'Level 4: Choking & Airway Emergencies', 'Child Choking Response',                  'Apply age-appropriate choking support for a child.',                           'medium', 9,  '{"pass_score":70,"steps":[]}' UNION ALL
    SELECT 'Level 4: Choking & Airway Emergencies', 'Unconscious Airway Emergency',             'Transition steps when the person becomes unresponsive.',                      'hard',   10, '{"pass_score":70,"steps":[]}'
) s ON l.title = s.level_title;

-- Level 5
INSERT IGNORE INTO scenarios (level_id, title, description, difficulty, estimated_minutes, content_json)
SELECT l.id, s.title, s.description, s.difficulty, s.estimated_minutes, s.content_json
FROM levels l
JOIN (
    SELECT 'Level 5: CPR & AED' AS level_title, 'CPR Compressions Technique'                  AS title, 'Perform correct compressions with timing and depth cues.'             AS description, 'hard'   AS difficulty, 10 AS estimated_minutes, '{"pass_score":70,"steps":[]}' AS content_json UNION ALL
    SELECT 'Level 5: CPR & AED', 'AED Use Flow',                                               'Use an AED safely following prompts and safety steps.',                       'hard',   10, '{"pass_score":70,"steps":[]}' UNION ALL
    SELECT 'Level 5: CPR & AED', 'CPR Cycles & Scene Management',                              'Maintain cycles and coordinate help efficiently.',                             'hard',   12, '{"pass_score":70,"steps":[]}'
) s ON l.title = s.level_title;

-- Level 6
INSERT IGNORE INTO scenarios (level_id, title, description, difficulty, estimated_minutes, content_json)
SELECT l.id, s.title, s.description, s.difficulty, s.estimated_minutes, s.content_json
FROM levels l
JOIN (
    SELECT 'Level 6: Fractures & Trauma Safety' AS level_title, 'Suspected Fracture Immobilization' AS title, 'Support and immobilize a suspected fracture safely.'           AS description, 'hard'   AS difficulty, 10 AS estimated_minutes, '{"pass_score":70,"steps":[]}' AS content_json UNION ALL
    SELECT 'Level 6: Fractures & Trauma Safety', 'Sprain Support & Safe Care',                       'Support a sprain safely and choose appropriate steps.',                 'hard',   10, '{"pass_score":70,"steps":[]}' UNION ALL
    SELECT 'Level 6: Fractures & Trauma Safety', 'Head/Spine Injury Precautions',                    'Make safe decisions when spine injury is suspected.',                    'hard',   12, '{"pass_score":70,"steps":[]}'
) s ON l.title = s.level_title;

-- Level 7
INSERT IGNORE INTO scenarios (level_id, title, description, difficulty, estimated_minutes, content_json)
SELECT l.id, s.title, s.description, s.difficulty, s.estimated_minutes, s.content_json
FROM levels l
JOIN (
    SELECT 'Level 7: Advanced Decision-Making' AS level_title, 'Prioritizing Actions'         AS title, 'Choose the most urgent actions under time pressure.'                 AS description, 'hard'   AS difficulty, 12 AS estimated_minutes, '{"pass_score":70,"steps":[]}' AS content_json UNION ALL
    SELECT 'Level 7: Advanced Decision-Making', 'Mixed Emergency: Bleeding + Shock',           'Handle multiple symptoms while keeping safety.',                               'hard',   14, '{"pass_score":70,"steps":[]}' UNION ALL
    SELECT 'Level 7: Advanced Decision-Making', 'Final Integrated Scenario',                   'Full scenario combining skills from previous levels.',                         'hard',   15, '{"pass_score":70,"steps":[]}'
) s ON l.title = s.level_title;

-- -----------------------------
-- 3) PREREQUISITES (Within each level: scenario 2 requires 1, scenario 3 requires 2)
-- -----------------------------

-- Level 1
INSERT IGNORE INTO scenario_prerequisites (scenario_id, required_scenario_id)
SELECT s2.id, s1.id
FROM scenarios s1
JOIN scenarios s2 ON s1.level_id = s2.level_id
JOIN levels l ON l.id = s1.level_id
WHERE l.title = 'Level 1: First Aid Foundations'
  AND (
      (s1.title = 'Scene Safety Check'              AND s2.title = 'Check Responsiveness & Call Help') OR
      (s1.title = 'Check Responsiveness & Call Help' AND s2.title = 'Recovery Position Basics')
  );

-- Level 2
INSERT IGNORE INTO scenario_prerequisites (scenario_id, required_scenario_id)
SELECT s2.id, s1.id
FROM scenarios s1
JOIN scenarios s2 ON s1.level_id = s2.level_id
JOIN levels l ON l.id = s1.level_id
WHERE l.title = 'Level 2: Bleeding & Wounds'
  AND (
      (s1.title = 'Minor Wound Care'                 AND s2.title = 'Severe Bleeding: Direct Pressure') OR
      (s1.title = 'Severe Bleeding: Direct Pressure' AND s2.title = 'Bandaging & Monitoring')
  );

-- Level 3
INSERT IGNORE INTO scenario_prerequisites (scenario_id, required_scenario_id)
SELECT s2.id, s1.id
FROM scenarios s1
JOIN scenarios s2 ON s1.level_id = s2.level_id
JOIN levels l ON l.id = s1.level_id
WHERE l.title = 'Level 3: Burns & Temperature Injuries'
  AND (
      (s1.title = 'Minor Burns: Cooling & Covering'  AND s2.title = 'Severe Burns: Safety Precautions') OR
      (s1.title = 'Severe Burns: Safety Precautions'  AND s2.title = 'Heat Illness Recognition')
  );

-- Level 4
INSERT IGNORE INTO scenario_prerequisites (scenario_id, required_scenario_id)
SELECT s2.id, s1.id
FROM scenarios s1
JOIN scenarios s2 ON s1.level_id = s2.level_id
JOIN levels l ON l.id = s1.level_id
WHERE l.title = 'Level 4: Choking & Airway Emergencies'
  AND (
      (s1.title = 'Adult Choking Response' AND s2.title = 'Child Choking Response') OR
      (s1.title = 'Child Choking Response' AND s2.title = 'Unconscious Airway Emergency')
  );

-- Level 5
INSERT IGNORE INTO scenario_prerequisites (scenario_id, required_scenario_id)
SELECT s2.id, s1.id
FROM scenarios s1
JOIN scenarios s2 ON s1.level_id = s2.level_id
JOIN levels l ON l.id = s1.level_id
WHERE l.title = 'Level 5: CPR & AED'
  AND (
      (s1.title = 'CPR Compressions Technique' AND s2.title = 'AED Use Flow') OR
      (s1.title = 'AED Use Flow'               AND s2.title = 'CPR Cycles & Scene Management')
  );

-- Level 6
INSERT IGNORE INTO scenario_prerequisites (scenario_id, required_scenario_id)
SELECT s2.id, s1.id
FROM scenarios s1
JOIN scenarios s2 ON s1.level_id = s2.level_id
JOIN levels l ON l.id = s1.level_id
WHERE l.title = 'Level 6: Fractures & Trauma Safety'
  AND (
      (s1.title = 'Suspected Fracture Immobilization' AND s2.title = 'Sprain Support & Safe Care') OR
      (s1.title = 'Sprain Support & Safe Care'        AND s2.title = 'Head/Spine Injury Precautions')
  );

-- Level 7
INSERT IGNORE INTO scenario_prerequisites (scenario_id, required_scenario_id)
SELECT s2.id, s1.id
FROM scenarios s1
JOIN scenarios s2 ON s1.level_id = s2.level_id
JOIN levels l ON l.id = s1.level_id
WHERE l.title = 'Level 7: Advanced Decision-Making'
  AND (
      (s1.title = 'Prioritizing Actions'              AND s2.title = 'Mixed Emergency: Bleeding + Shock') OR
      (s1.title = 'Mixed Emergency: Bleeding + Shock' AND s2.title = 'Final Integrated Scenario')
  );

-- -----------------------------
-- Cross-level prerequisites:
-- First scenario of each level requires last scenario of the previous level
-- -----------------------------
INSERT IGNORE INTO scenario_prerequisites (scenario_id, required_scenario_id)
SELECT first_sc.id AS scenario_id, last_sc.id AS required_scenario_id
FROM levels curr_lvl
JOIN levels prev_lvl ON prev_lvl.order_num = curr_lvl.order_num - 1
JOIN scenarios first_sc ON first_sc.level_id = curr_lvl.id
JOIN scenarios last_sc  ON last_sc.level_id  = prev_lvl.id
WHERE curr_lvl.order_num > 1
  AND first_sc.id = (
      SELECT id FROM scenarios
      WHERE level_id = curr_lvl.id
      ORDER BY id ASC LIMIT 1
  )
  AND last_sc.id = (
      SELECT id FROM scenarios
      WHERE level_id = prev_lvl.id
      ORDER BY id DESC LIMIT 1
  );