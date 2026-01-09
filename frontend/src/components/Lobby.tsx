import React, { useState } from 'react';
import { Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents } from '@hanazoverse/shared';

interface LobbyProps {
    socket: Socket<ServerToClientEvents, ClientToServerEvents>;
}

export const Lobby: React.FC<LobbyProps> = ({ socket }) => {
    const [roomIdToJoin, setRoomIdToJoin] = useState('');

    const handleCreateRoom = () => {
        socket.emit('create_room');
    };

    const handleJoinRoom = (e: React.FormEvent) => {
        e.preventDefault();
        if (roomIdToJoin.trim()) {
            socket.emit('join_room', roomIdToJoin);
        }
    };

    return (
        <div className="lobby-container">
            <h2>Hanazoverse Lobby</h2>

            <div className="lobby-actions">
                <div className="create-section">
                    <button onClick={handleCreateRoom}>Create New Room</button>
                </div>

                <div className="divider">OR</div>

                <form className="join-section" onSubmit={handleJoinRoom}>
                    <input
                        type="text"
                        placeholder="Enter Room ID"
                        value={roomIdToJoin}
                        onChange={(e) => setRoomIdToJoin(e.target.value)}
                    />
                    <button type="submit" disabled={!roomIdToJoin}>Join Room</button>
                </form>
            </div>
        </div>
    );
};
