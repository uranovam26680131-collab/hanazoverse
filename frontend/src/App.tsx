import { useEffect, useState } from 'react'
import './App.css'
import { io, Socket } from 'socket.io-client'
import { ClientToServerEvents, ServerToClientEvents, Player, GameState } from '@hanazoverse/shared';
import { Lobby } from './components/Lobby';
import { GameBoard } from './components/GameBoard';

const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io('http://localhost:3000');

function App() {
    const [isConnected, setIsConnected] = useState(socket.connected);
    const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
    const [players, setPlayers] = useState<Player[]>([]);
    const [gameState, setGameState] = useState<GameState | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        function onConnect() {
            setIsConnected(true);
            setError(null);
        }

        function onDisconnect() {
            setIsConnected(false);
        }

        function onRoomJoined(roomId: string, roomPlayers: Player[]) {
            setCurrentRoomId(roomId);
            setPlayers(roomPlayers);
            setError(null);
        }

        function onPlayerJoined(player: Player) {
            setPlayers(prev => [...prev, player]);
        }

        function onStateUpdate(newItem: GameState) {
            setGameState(newItem);
        }

        function onGameStarted(initialState: GameState) {
            setGameState(initialState);
        }

        function onCardPlayed(playerId: string, cardName: string, description: string) {
            const player = players.find(p => p.id === playerId);
            const name = player?.name || 'Unknown';
            // Simple log for now
            console.log(`${name} played ${cardName}: ${description}`);
            // Maybe show toast in future
        }

        function onError(message: string) {
            setError(message);
            setTimeout(() => setError(null), 5000);
        }

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('room_joined', onRoomJoined);
        socket.on('player_joined', onPlayerJoined);
        socket.on('game_started', onGameStarted);
        socket.on('state_update', onStateUpdate);
        socket.on('card_played', onCardPlayed);
        socket.on('error', onError);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('room_joined', onRoomJoined);
            socket.off('player_joined', onPlayerJoined);
            socket.off('game_started', onGameStarted);
            socket.off('state_update', onStateUpdate);
            socket.off('card_played', onCardPlayed);
            socket.off('error', onError);
        };
    }, []);

    const handleStartGame = () => {
        socket.emit('start_game');
    };

    return (
        <>
            <h1>Hanazoverse</h1>
            {error && <div className="error-message">{error}</div>}
            <div className="status-bar">
                <p>Status: {isConnected ? 'Connected' : 'Disconnected'}</p>
                {currentRoomId && <p>Room: {currentRoomId}</p>}
            </div>

            {!currentRoomId ? (
                <Lobby socket={socket} />
            ) : !gameState?.isPlaying ? (
                <div className="waiting-room">
                    <h2>Waiting Room</h2>
                    <div className="players-list">
                        <h3>Players:</h3>
                        <ul>
                            {players.map(p => (
                                <li key={p.id}>{p.name} {p.id === socket.id ? '(You)' : ''}</li>
                            ))}
                        </ul>
                    </div>
                    {players.length >= 2 && players[0].id === socket.id && (
                        <button onClick={handleStartGame}>Start Game</button>
                    )}
                    {players.length < 2 && <p>Waiting for another player...</p>}
                </div>
            ) : (
                <GameBoard
                    socket={socket}
                    gameState={gameState}
                    players={players}
                    myId={socket.id || ''}
                />
            )}
        </>
    )
}

export default App
