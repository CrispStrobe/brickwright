import PropTypes from 'prop-types';
import React from 'react';
import bindAll from 'lodash.bindall';
import ConnectionModalComponent, {PHASES} from '../components/connection-modal/connection-modal.jsx';
import VM from 'scratch-vm';
import analytics from '../lib/analytics';
import log from '../lib/log.js';
import extensionData from '../lib/libraries/extensions/index.jsx';
import {connect} from 'react-redux';

import {closeConnectionModal} from '../reducers/modals';
import {isMicroBitUpdateSupported, selectAndUpdateMicroBit} from '../lib/microbit-update';
import {peripheralEventMatches} from '../lib/peripheral-event.js';

class ConnectionModal extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleScanning',
            'handleStartScan',
            'stopPendingAttempt',
            'handleCancel',
            'handleConnected',
            'handleConnecting',
            'handlePeripheralPicked',
            'handleDisconnect',
            'handleDisconnected',
            'handleError',
            'handleHelp',
            'handleSendUpdate',
            'handleUpdatePeripheral'
        ]);
        this._updateIntent = null;
        this._updateDisposed = false;
        this._pendingAttempt = null;
        this._closing = false;
        this.state = {
            failureReason: null,
            phase: props.vm.getPeripheralIsConnected(props.extensionId) ?
                PHASES.connected : PHASES.scanning
        };
    }
    componentDidMount () {
        this.props.vm.on('PERIPHERAL_CONNECTED', this.handleConnected);
        this.props.vm.on('PERIPHERAL_DISCONNECTED', this.handleDisconnected);
        this.props.vm.on('USER_PICKED_PERIPHERAL', this.handlePeripheralPicked);
        this.props.vm.on('PERIPHERAL_REQUEST_ERROR', this.handleError);
        this.props.vm.on('PERIPHERAL_CONNECTION_LOST_ERROR', this.handleError);
    }
    componentDidUpdate (previousProps) {
        if (previousProps.extensionId === this.props.extensionId) return;
        this._updateIntent = null;
        this.stopPendingAttempt();
        this.setState({
            phase: this.props.vm.getPeripheralIsConnected(this.props.extensionId) ? PHASES.connected : PHASES.scanning,
            failureReason: null
        });
    }
    componentWillUnmount () {
        this._updateDisposed = true;
        this._updateIntent = null;
        this.props.vm.removeListener('PERIPHERAL_CONNECTED', this.handleConnected);
        this.props.vm.removeListener('PERIPHERAL_DISCONNECTED', this.handleDisconnected);
        this.props.vm.removeListener('USER_PICKED_PERIPHERAL', this.handlePeripheralPicked);
        this.props.vm.removeListener('PERIPHERAL_REQUEST_ERROR', this.handleError);
        this.props.vm.removeListener('PERIPHERAL_CONNECTION_LOST_ERROR', this.handleError);
        this.stopPendingAttempt();
    }
    stopPendingAttempt () {
        const attempt = this._pendingAttempt;
        this._pendingAttempt = null;
        if (!attempt) return;
        const {vm, extensionId} = attempt;
        try {
            if (!vm.getPeripheralIsConnected(extensionId)) vm.disconnectPeripheral(extensionId);
        } catch (error) {
            log.warn('Could not close the peripheral connection attempt', error);
        }
    }
    handleStartScan () {
        if (this._updateDisposed || this._closing || this.state.phase !== PHASES.scanning) return;
        const {extensionId, vm} = this.props;
        this._pendingAttempt = {extensionId, vm};
        try {
            vm.scanForPeripheral(extensionId);
        } catch (error) {
            this.handleError({extensionId, reason: error?.message});
        }
    }
    handleScanning () {
        this._updateIntent = null;
        this.stopPendingAttempt();
        this.setState({phase: PHASES.scanning, failureReason: null});
    }
    handlePeripheralPicked (peripherals, event) {
        const {extensionId, vm} = this.props;
        const attempt = this._pendingAttempt;
        if (!attempt || attempt.extensionId !== extensionId || attempt.vm !== vm ||
            !peripheralEventMatches(extensionId, event) || !peripherals) return;
        const pickedId = event?.peripheralId;
        if (pickedId !== undefined) {
            if (Object.prototype.hasOwnProperty.call(peripherals, pickedId) &&
                peripherals[pickedId]?.peripheralId === pickedId) this.handleConnecting(pickedId);
            return;
        }
        // Older extensions send only a map. A single candidate identifies the chooser selection.
        const candidates = Object.values(peripherals);
        if (candidates.length === 1) this.handleConnecting(candidates[0]?.peripheralId);
    }
    handleConnecting (peripheralId) {
        if (this._updateDisposed || this._closing || this._pendingAttempt?.connecting ||
            this.state.phase !== PHASES.scanning) return;
        if (!((typeof peripheralId === 'string' && peripheralId.length) || Number.isFinite(peripheralId))) return;
        const {extensionId, vm} = this.props;
        const attempt = {extensionId, vm, connecting: true};
        this._pendingAttempt = attempt;
        this.setState({phase: PHASES.connecting, failureReason: null}, () => {
            if (this._pendingAttempt !== attempt || this.props.extensionId !== extensionId ||
                this.state.phase !== PHASES.connecting) return;
            analytics.event({category: 'extensions', action: 'connecting', label: extensionId});
            try {
                vm.connectPeripheral(extensionId, peripheralId);
            } catch (error) {
                this.handleError({extensionId, reason: error?.message});
            }
        });
    }
    handleDisconnect () {
        this._updateIntent = null;
        this._pendingAttempt = null;
        this._closing = true;
        try {
            this.props.vm.disconnectPeripheral(this.props.extensionId);
        } finally {
            this.props.onCancel();
        }
    }
    handleCancel () {
        this._updateIntent = null;
        this._closing = true;
        this.stopPendingAttempt();
        this.props.onCancel();
    }
    handleError (event) {
        const {extensionId, vm} = this.props;
        const {phase} = this.state;
        if (this._closing || !peripheralEventMatches(extensionId, event) || phase === PHASES.updatePeripheral) return;
        if (!event?.extensionId && phase === PHASES.connected && vm.getPeripheralIsConnected(extensionId)) return;
        const failureReason = typeof event?.reason === 'string' ? event.reason.trim().slice(0, 240) : '';
        if (!failureReason && phase === PHASES.error && this.state.failureReason) return;
        const waitingForService = !failureReason && (phase === PHASES.scanning || phase === PHASES.unavailable);
        this.setState({phase: waitingForService ? PHASES.unavailable : PHASES.error, failureReason});
        this.stopPendingAttempt();
        if (!waitingForService && phase !== PHASES.error) {
            analytics.event({category: 'extensions', action: 'connecting error', label: extensionId});
        }
    }
    handleDisconnected (event) {
        const {extensionId, vm} = this.props;
        const {phase} = this.state;
        const connecting = phase === PHASES.connecting && event?.extensionId === extensionId;
        if (this._closing || (phase !== PHASES.connected && !connecting) ||
            !peripheralEventMatches(extensionId, event) || vm.getPeripheralIsConnected(extensionId)) return;
        this._pendingAttempt = null;
        this.setState({phase: PHASES.error, failureReason: null});
    }
    handleConnected (event) {
        const {extensionId, vm} = this.props;
        if (this._closing || !peripheralEventMatches(extensionId, event) ||
            this.state.phase === PHASES.updatePeripheral ||
            this.state.phase === PHASES.connected || !vm.getPeripheralIsConnected(extensionId)) return;
        this._pendingAttempt = null;
        this.setState({phase: PHASES.connected, failureReason: null});
        analytics.event({category: 'extensions', action: 'connected', label: extensionId});
    }
    handleHelp () {
        const extension = extensionData.find(ext => ext.extensionId === this.props.extensionId);
        if (extension?.helpLink) window.open(extension.helpLink, '_blank');
        analytics.event({
            category: 'extensions',
            action: 'help',
            label: this.props.extensionId
        });
    }
    handleUpdatePeripheral () {
        this._updateIntent = null;
        this.setState({
            phase: PHASES.updatePeripheral
        });
        this.stopPendingAttempt();
        analytics.event({
            category: 'extensions',
            action: 'enter peripheral update flow',
            label: this.props.extensionId
        });
    }
    /**
     * Handle sending an update to the peripheral.
     * @param {function(number): void} [progressCallback] Optional callback for progress updates in the range of [0..1].
     * @returns {Promise} Resolves when the update is complete.
     */
    handleSendUpdate (progressCallback, {isCurrent: isActionCurrent = () => true} = {}) {
        const intent = {};
        const extensionId = this.props.extensionId;
        this._updateIntent = intent;
        const isCurrent = () => !this._updateDisposed && this._updateIntent === intent &&
            this.props.extensionId === extensionId && isActionCurrent();
        analytics.event({
            category: 'extensions',
            action: 'send update to peripheral',
            label: this.props.extensionId
        });

        // TODO: get this functionality from the extension
        const progress = typeof progressCallback === 'function' ? value => {
            if (isCurrent()) progressCallback(value);
        } : progressCallback;
        return selectAndUpdateMicroBit(progress, {isCurrent}).finally(() => {
            if (this._updateIntent === intent) this._updateIntent = null;
        });
    }
    render () {
        const extension = extensionData.find(ext => ext.extensionId === this.props.extensionId);
        const canUpdatePeripheral = (this.props.extensionId === 'microbit') && isMicroBitUpdateSupported();
        return (
            <ConnectionModalComponent
                key={this.props.extensionId}
                connectingMessage={extension?.connectingMessage}
                connectionIconURL={extension?.connectionIconURL}
                connectionSmallIconURL={extension?.connectionSmallIconURL}
                connectionTipIconURL={extension?.connectionTipIconURL}
                extensionId={this.props.extensionId}
                failureReason={this.state.failureReason}
                name={extension?.name}
                phase={this.state.phase}
                title={this.props.extensionId}
                useAutoScan={Boolean(extension?.useAutoScan)}
                vm={this.props.vm}
                onCancel={this.handleCancel}
                onConnected={this.handleConnected}
                onConnecting={this.handleConnecting}
                onDisconnect={this.handleDisconnect}
                onHelp={this.handleHelp}
                onScanning={this.handleScanning}
                onStartScan={this.handleStartScan}
                onStopScan={this.stopPendingAttempt}
                onSendPeripheralUpdate={canUpdatePeripheral ? this.handleSendUpdate : null}
                onUpdatePeripheral={canUpdatePeripheral ? this.handleUpdatePeripheral : null}
            />
        );
    }
}

ConnectionModal.propTypes = {
    extensionId: PropTypes.string.isRequired,
    onCancel: PropTypes.func.isRequired,
    vm: PropTypes.instanceOf(VM).isRequired
};

const mapStateToProps = state => ({
    extensionId: state.scratchGui.connectionModal.extensionId
});

const mapDispatchToProps = dispatch => ({
    onCancel: () => {
        dispatch(closeConnectionModal());
    }
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(ConnectionModal);
