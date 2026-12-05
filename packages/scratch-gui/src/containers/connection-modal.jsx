import PropTypes from 'prop-types';
import React from 'react';
import bindAll from 'lodash.bindall';
import ConnectionModalComponent, {PHASES} from '../components/connection-modal/connection-modal.jsx';
import VM from 'scratch-vm';
import analytics from '../lib/analytics';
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
            'handleCancel',
            'handleConnected',
            'handleConnecting',
            'handleDisconnect',
            'handleError',
            'handleHelp',
            'handleSendUpdate',
            'handleUpdatePeripheral'
        ]);
        this._updateIntent = null;
        this._updateDisposed = false;
        this.state = {
            failureReason: null,
            phase: props.vm.getPeripheralIsConnected(props.extensionId) ?
                PHASES.connected : PHASES.scanning
        };
    }
    componentDidMount () {
        this.props.vm.on('PERIPHERAL_CONNECTED', this.handleConnected);
        this.props.vm.on('PERIPHERAL_REQUEST_ERROR', this.handleError);
        this.props.vm.on('PERIPHERAL_CONNECTION_LOST_ERROR', this.handleError);
    }
    componentDidUpdate (previousProps) {
        if (previousProps.extensionId === this.props.extensionId) return;
        this._updateIntent = null;
        if (!this.props.vm.getPeripheralIsConnected(previousProps.extensionId)) {
            this.props.vm.disconnectPeripheral(previousProps.extensionId);
        }
        this.setState({
            phase: this.props.vm.getPeripheralIsConnected(this.props.extensionId) ? PHASES.connected : PHASES.scanning,
            failureReason: null
        });
    }
    componentWillUnmount () {
        this._updateDisposed = true;
        this._updateIntent = null;
        this.props.vm.removeListener('PERIPHERAL_CONNECTED', this.handleConnected);
        this.props.vm.removeListener('PERIPHERAL_REQUEST_ERROR', this.handleError);
        this.props.vm.removeListener('PERIPHERAL_CONNECTION_LOST_ERROR', this.handleError);
    }
    handleScanning () {
        this._updateIntent = null;
        this.setState({phase: PHASES.scanning, failureReason: null});
    }
    handleConnecting (peripheralId) {
        const {extensionId, vm} = this.props;
        this.setState({phase: PHASES.connecting, failureReason: null}, () => {
            if (this._updateDisposed || this.props.extensionId !== extensionId ||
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
        try {
            this.props.vm.disconnectPeripheral(this.props.extensionId);
        } finally {
            this.props.onCancel();
        }
    }
    handleCancel () {
        this._updateIntent = null;
        try {
            // If we're not connected to a peripheral, close the websocket so we stop scanning.
            if (!this.props.vm.getPeripheralIsConnected(this.props.extensionId)) {
                this.props.vm.disconnectPeripheral(this.props.extensionId);
            }
        } finally {
            // Close the modal.
            this.props.onCancel();
        }
    }
    handleError (event) {
        const {extensionId, vm} = this.props;
        const {phase} = this.state;
        if (!peripheralEventMatches(extensionId, event) || phase === PHASES.updatePeripheral) return;
        if (!event?.extensionId && phase === PHASES.connected && vm.getPeripheralIsConnected(extensionId)) return;
        const failureReason = typeof event?.reason === 'string' ? event.reason.trim().slice(0, 240) : '';
        if (!failureReason && phase === PHASES.error && this.state.failureReason) return;
        const waitingForService = !failureReason && (phase === PHASES.scanning || phase === PHASES.unavailable);
        this.setState({phase: waitingForService ? PHASES.unavailable : PHASES.error, failureReason});
        if (!waitingForService && phase !== PHASES.error) {
            analytics.event({category: 'extensions', action: 'connecting error', label: extensionId});
        }
    }
    handleConnected (event) {
        const {extensionId, vm} = this.props;
        if (!peripheralEventMatches(extensionId, event) || this.state.phase === PHASES.updatePeripheral ||
            this.state.phase === PHASES.connected || !vm.getPeripheralIsConnected(extensionId)) return;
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
