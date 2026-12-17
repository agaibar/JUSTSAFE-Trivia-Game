from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from games import services
from games.models import MAX_PLAYERS, Difficulty, GameCategoryResult, GameRecord, GameType, PlayMode


class CategoryResultInputSerializer(serializers.Serializer):
    category_id = serializers.SlugField(max_length=40)
    answered = serializers.IntegerField(min_value=0, max_value=services.MAX_ANSWERS_PER_CATEGORY)
    correct = serializers.IntegerField(min_value=0, max_value=services.MAX_ANSWERS_PER_CATEGORY)


class GameInputSerializer(serializers.Serializer):
    """
    A finished game, as the frontend reports it. `categories` lists every category of
    the game, including those with no answers.
    """

    client_game_id = serializers.UUIDField()
    game_type = serializers.ChoiceField(choices=GameType.choices)
    # Only the games a device runs: a game on several devices is recorded by the server
    # itself when its room ends (play/results.py), so a device can neither send it nor
    # count it twice.
    play_mode = serializers.ChoiceField(choices=[(PlayMode.SINGLE_PLAYER, 'Single Player'), (PlayMode.ONE_DEVICE, 'One Device')])
    player_count = serializers.IntegerField(min_value=1, max_value=MAX_PLAYERS)
    difficulty = serializers.ChoiceField(choices=Difficulty.choices)
    parts_per_piece = serializers.IntegerField(
        min_value=1, max_value=services.MAX_PARTS_PER_PIECE, required=False, allow_null=True
    )
    categories = CategoryResultInputSerializer(many=True, allow_empty=False, max_length=services.MAX_CATEGORIES)
    # Trivia: the account holder answered their final question right.
    won = serializers.BooleanField(required=False, allow_null=True)

    def validate(self, data):
        try:
            services.validate_game(data)
        except DjangoValidationError as error:
            raise serializers.ValidationError({'non_field_errors': error.messages})
        return data


class CategoryResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = GameCategoryResult
        fields = ['category_id', 'answered', 'correct']


class GameSerializer(serializers.ModelSerializer):
    """A saved game with its derived figures (never stored)."""

    categories = CategoryResultSerializer(many=True, read_only=True)
    questions_answered = serializers.SerializerMethodField()
    correct_answers = serializers.SerializerMethodField()
    kit_pieces_completed = serializers.SerializerMethodField()
    won = serializers.SerializerMethodField()

    class Meta:
        model = GameRecord
        fields = [
            'id',
            'client_game_id',
            'game_type',
            'play_mode',
            'player_count',
            'difficulty',
            'parts_per_piece',
            'finished_at',
            'questions_answered',
            'correct_answers',
            'kit_pieces_completed',
            'won',
            'categories',
        ]

    def get_questions_answered(self, game):
        return services.questions_answered(game)

    def get_correct_answers(self, game):
        return services.correct_answers(game)

    def get_kit_pieces_completed(self, game):
        return services.kit_pieces_completed(game)

    def get_won(self, game):
        return services.won(game)
