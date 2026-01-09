import React from 'react';
import { Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents, Player, GameState } from '@hanazoverse/shared';

interface GameBoardProps {
    socket: Socket<ServerToClientEvents, ClientToServerEvents>;
    gameState: GameState;
    players: Player[];
    myId: string;
}

export const GameBoard: React.FC<GameBoardProps> = ({ socket, gameState, players, myId }) => {
    const activePlayer = players.find(p => p.id === gameState.activePlayerId);
    const isMyTurn = gameState.activePlayerId === myId;
    const opponent = players.find(p => p.id !== myId);
    const me = players.find(p => p.id === myId);

    const handleEndTurn = () => {
        socket.emit('end_turn');
    };

    const handlePlayCard = (cardId: string) => {
        if (isMyTurn) {
            socket.emit('play_card', cardId);
        }
    };

    return (
        <div className="game-board-container">
            <div className="turn-indicator">
                <h2>Turn: {gameState.turn}</h2>
                <h3 style={{ color: isMyTurn ? 'green' : 'red' }}>
                    {isMyTurn ? "YOUR TURN" : `${activePlayer?.name}'s Turn`}
                </h3>
                {gameState.winnerId && <h1>WINNER: {players.find(p => p.id === gameState.winnerId)?.name}</h1>}
            </div>

            <div className="battle-field">
                <div className="opponent-area player-area">
                    <h4>{opponent?.name} (HP: {opponent?.hp})</h4>
                    <div className="hand">
                        {/* Opponent hand is hidden or simplified */}
                        {opponent?.hand.map((c, i) => (
                            <div key={i} className="card-back">Card</div>
                        ))}
                    </div>
                </div>

                <div className="center-area">
                    {/* Placeholder for log/visuals */}
                </div>

                <div className="my-area player-area">
                    <h4>{me?.name} (HP: {me?.hp})</h4>
                    <div className="hand">
                        {me?.hand.map((c) => (
                            <div
                                key={c.id}
                                className="card"
                                onClick={() => handlePlayCard(c.id)}
                                style={{ cursor: isMyTurn ? 'pointer' : 'not-allowed', borderColor: isMyTurn ? 'gold' : 'gray' }}
                            >
                                <strong>{c.name}</strong><br />
                                Power: {c.power}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="actions-bar">
                <button
                    onClick={handleEndTurn}
                    disabled={!isMyTurn}
                    className="end-turn-btn"
                >
                    End Turn
                </button>
            </div>
        </div>
    );
};
