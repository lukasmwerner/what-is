# what-is-game

Please make an implementation of the popular game show where topics are
typically trivia questions and all answers must be in the form of a question.

## Host Flow

When a game host sets up a game they will upload a spreadsheet which will have the following columns:

- `round` = round (options: 1, 2, final)
- `cat` = category title
- `val` = clue value (options: 200, 400, 600, 800, 1000 for round 1 and 400, 800, 1200, 1600, 2000 for round 2)
- `q` = clue (question)
- `a` = answer
- `dd` = daily double (options: TRUE or FALSE)
- `type` = clue type (options: TEXT, IMAGE, AUDIO, VIDEO)
- `topCaption` = top caption for a media (image, audio or video) clue
- `bottomCaption` = bottom caption for a media (image, audio or video) clue
- `answerType` = answer type (options: TEXT, IMAGE, AUDIO, VIDEO)
- `answerTopCaption` = top caption for a media (image, audio or video) answer
- `answerBottomCaption` = bottom caption for a media (image, audio or video) answer

There can only be 6 categories in a round (and only 1 in the final round). If
the host uploads more, give an error. Captions can be left empty.

If there are any import errors it should show this to the game host.

After this has completed, the host will be given a custom game URL which will
allow them to share the game with teams who will login via that link to play.

The host will have a board where they can click on any of the questions. After
the host enables buzzing, teams will be able to buzz in and answer. The host
will have the ability to say yes or no if it was right. If the team got the
question wrong the game will take the money away from the team while opening it
up to the floor again.

After clearing a board, the game will move on the next round.

## Team Flow

After getting the link, the team will set a name and have a buzzer screen which
will allow them to buzz in after there is a question on the host's board.



