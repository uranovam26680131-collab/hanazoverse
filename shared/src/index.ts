export interface Card {
    id: string;
    name: string;
    power: number;
}

export interface Player {
    id: string;
    name: string;
    hp: number;
    hand: Card[];
}

export interface GameState {
    isPlaying: boolean;
    activePlayerId: string | null;
    winnerId: string | null;
    turn: number;
}

export interface Room {
    id: string;
    players: Player[];
    maxPlayers: number;
    gameState: GameState;
}

export interface ServerToClientEvents {
    room_created: (roomId: string) => void;
    room_joined: (roomId: string, players: Player[]) => void;
    player_joined: (player: Player) => void;
    game_started: (gameState: GameState) => void;
    state_update: (gameState: GameState) => void;
    card_played: (
        playerId: string,
        cardName: string,
        effectDescription: string
    ) => void;
    error: (message: string) => void;
}

export interface ClientToServerEvents {
    create_room: () => void;
    join_room: (roomId: string) => void;
    start_game: () => void;
    end_turn: () => void;
    play_card: (cardId: string) => void; // ← 追加
}
